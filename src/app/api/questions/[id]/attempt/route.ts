import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api/response";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { RESEARCH_CONFIG } from "@/lib/config/research";
import { gradeQuestion } from "@/lib/domain/scoring";
import {
  computeLevelFromXp,
  computeQuestionXp,
} from "@/lib/domain/gamification";
import { evaluateAndAwardBadges } from "@/lib/server/gamification-service";

const attemptBodySchema = z.object({
  selected_option_id: z.string().uuid().optional().nullable(),
  answer_text: z.string().trim().max(100).optional().nullable(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthContext();
  if (!ctx) {
    return apiError(401, "UNAUTHORIZED", "Silakan masuk terlebih dahulu.");
  }
  if (ctx.accountType === "kontrol") {
    return apiError(
      403,
      "FORBIDDEN",
      "Akun kelas kontrol tidak memiliki akses latihan atau misi."
    );
  }

  const rate = await checkRateLimit({
    key: ctx.userId,
    action: "question_attempt",
    maxRequests: RESEARCH_CONFIG.rateLimits.questionAttempt.maxRequests,
    windowSeconds: RESEARCH_CONFIG.rateLimits.questionAttempt.windowSeconds,
  });
  if (!rate.allowed) {
    return apiError(429, "RATE_LIMITED", "Terlalu banyak percobaan. Tunggu sebentar.");
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError(400, "BAD_REQUEST", "Body JSON tidak valid.");
  }

  const parsed = attemptBodySchema.safeParse(body);
  if (!parsed.success) {
    return apiError(400, "VALIDATION_ERROR", "Format jawaban tidak valid.");
  }

  const { id: questionId } = await context.params;
  const admin = createSupabaseAdminClient();

  const { data: question } = await admin
    .from("questions")
    .select(
      "id, module_id, mission_id, purpose, answer_type, numeric_answer, numeric_tolerance, explanation, base_xp, question_options(id, label, option_text, is_correct, feedback)"
    )
    .eq("id", questionId)
    .maybeSingle();

  if (!question) {
    return apiError(404, "NOT_FOUND", "Soal tidak ditemukan.");
  }
  if (question.purpose === "test") {
    return apiError(
      403,
      "FORBIDDEN",
      "Soal tes hanya dapat dijawab melalui sesi tes resmi."
    );
  }

  const [
    { data: prevAttempts },
    { data: hintEvents },
    { data: existingXpTx },
  ] = await Promise.all([
    admin
      .from("attempts")
      .select("id, is_correct, attempt_no")
      .eq("student_id", ctx.userId)
      .eq("question_id", questionId)
      .is("test_session_id", null),
    admin
      .from("app_events")
      .select("payload")
      .eq("type", "hint_opened")
      .contains("payload", { student_id: ctx.userId, question_id: questionId }),
    admin
      .from("xp_transactions")
      .select("id")
      .eq("student_id", ctx.userId)
      .eq("source_type", "question")
      .eq("source_id", questionId)
      .maybeSingle(),
  ]);

  const attemptNo = (prevAttempts?.length ?? 0) + 1;
  const openedHintLevels = new Set(
    (hintEvents ?? [])
      .map((ev) => Number((ev.payload as { level?: number })?.level))
      .filter((n) => Number.isFinite(n))
  );
  const hintsUsed = Math.min(3, openedHintLevels.size);

  const graded = gradeQuestion(
    {
      id: question.id,
      answer_type: question.answer_type,
      numeric_answer: question.numeric_answer,
      numeric_tolerance: question.numeric_tolerance,
      explanation: question.explanation,
      options: question.question_options ?? [],
    },
    parsed.data
  );

  await admin.from("attempts").insert({
    student_id: ctx.userId,
    question_id: questionId,
    test_session_id: null,
    selected_option_id:
      question.answer_type === "mcq"
        ? parsed.data.selected_option_id ?? null
        : null,
    answer_text:
      question.answer_type === "numeric"
        ? parsed.data.answer_text ?? null
        : null,
    is_correct: graded.isCorrect,
    hints_used: hintsUsed,
    attempt_no: attemptNo,
  });

  const xpInfo = graded.isCorrect
    ? computeQuestionXp({
        baseXp: question.base_xp ?? 10,
        hintsUsed,
        attemptNo,
        alreadyAwarded: Boolean(existingXpTx),
      })
    : computeQuestionXp({
        baseXp: question.base_xp ?? 10,
        hintsUsed,
        attemptNo,
        alreadyAwarded: true,
      });

  if (graded.isCorrect && xpInfo.awarded > 0) {
    await admin.rpc("fn_award_xp", {
      p_student_id: ctx.userId,
      p_source_type: "question",
      p_source_id: questionId,
      p_xp: xpInfo.awarded,
    });
  }

  // Update mission progress if question belongs to a mission
  let missionSummary: { status: string; score_pct: number } | null = null;
  if (question.purpose === "mission" && question.mission_id) {
    const [{ data: missionRow }, { data: missionQs }, { data: missionAttempts }] =
      await Promise.all([
        admin
          .from("missions")
          .select("id, xp_reward")
          .eq("id", question.mission_id)
          .single(),
        admin
          .from("questions")
          .select("id, base_xp")
          .eq("mission_id", question.mission_id)
          .eq("purpose", "mission"),
        admin
          .from("attempts")
          .select("question_id, is_correct")
          .eq("student_id", ctx.userId)
          .is("test_session_id", null),
      ]);

    const qIds = (missionQs ?? []).map((q) => q.id);
    const solvedIds = new Set(
      (missionAttempts ?? [])
        .filter((a) => qIds.includes(a.question_id) && a.is_correct)
        .map((a) => a.question_id)
    );

    const { data: xpForQuestions } = await admin
      .from("xp_transactions")
      .select("source_id, xp")
      .eq("student_id", ctx.userId)
      .eq("source_type", "question")
      .in("source_id", qIds.length > 0 ? qIds : ["00000000-0000-0000-0000-000000000000"]);

    const maxMissionXp = (missionQs ?? []).reduce(
      (sum, q) => sum + (q.base_xp ?? 10),
      0
    );
    const earnedMissionXp = (xpForQuestions ?? []).reduce(
      (sum, x) => sum + (x.xp ?? 0),
      0
    );

    const scorePct =
      maxMissionXp > 0
        ? Math.min(100, Math.round((earnedMissionXp / maxMissionXp) * 100))
        : 0;
    const allSolved = qIds.length > 0 && solvedIds.size === qIds.length;
    const status = allSolved ? "completed" : "in_progress";

    const { data: existingProg } = await admin
      .from("mission_progress")
      .select("best_score, status, completed_at")
      .eq("student_id", ctx.userId)
      .eq("mission_id", question.mission_id)
      .maybeSingle();

    const bestScore = Math.max(existingProg?.best_score ?? 0, scorePct);
    const finalStatus =
      existingProg?.status === "completed" || status === "completed"
        ? "completed"
        : "in_progress";

    await admin.from("mission_progress").upsert(
      {
        student_id: ctx.userId,
        mission_id: question.mission_id,
        status: finalStatus,
        best_score: bestScore,
        completed_at:
          finalStatus === "completed"
            ? existingProg?.completed_at ?? new Date().toISOString()
            : null,
      },
      { onConflict: "student_id,mission_id" }
    );

    // Bonus XP misi hanya bila seluruh soal misi tuntas & skor >= 70% (Tabel 22 PDF)
    if (
      allSolved &&
      scorePct >= RESEARCH_CONFIG.gamification.missionBonusMinScorePct &&
      (missionRow?.xp_reward ?? 0) > 0
    ) {
      await admin.rpc("fn_award_xp", {
        p_student_id: ctx.userId,
        p_source_type: "mission",
        p_source_id: question.mission_id,
        p_xp: missionRow!.xp_reward,
      });
    }

    missionSummary = { status: finalStatus, score_pct: scorePct };
  }

  // Recompute total XP -> level and evaluate mastery badges
  const [{ data: allXp }, newBadges] = await Promise.all([
    admin
      .from("xp_transactions")
      .select("xp")
      .eq("student_id", ctx.userId),
    evaluateAndAwardBadges(ctx.userId),
  ]);

  const totalXp = (allXp ?? []).reduce((s, r) => s + (r.xp ?? 0), 0);
  const level = computeLevelFromXp(totalXp);

  // Reveal explanation ONLY after correct answer or all 3 hints exhausted (Section 19.2 PDF)
  const revealExplanation = graded.isCorrect || hintsUsed >= 3;

  return apiSuccess({
    is_correct: graded.isCorrect,
    feedback: graded.feedback,
    explanation: revealExplanation ? question.explanation : null,
    xp: xpInfo,
    level,
    new_badges: newBadges,
    mission: missionSummary,
  });
}
