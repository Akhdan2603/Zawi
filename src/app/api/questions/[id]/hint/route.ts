import { apiError, apiSuccess } from "@/lib/api/response";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { RESEARCH_CONFIG } from "@/lib/config/research";

export async function POST(
  _req: Request,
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
      "Akun kelas kontrol tidak memiliki akses petunjuk soal."
    );
  }

  const rate = await checkRateLimit({
    key: ctx.userId,
    action: "question_hint",
    maxRequests: RESEARCH_CONFIG.rateLimits.questionHint.maxRequests,
    windowSeconds: RESEARCH_CONFIG.rateLimits.questionHint.windowSeconds,
  });
  if (!rate.allowed) {
    return apiError(
      429,
      "RATE_LIMITED",
      "Permintaan petunjuk terlalu cepat. Tunggu sebentar."
    );
  }

  const { id: questionId } = await context.params;
  const admin = createSupabaseAdminClient();

  // Disable hints during any active in_progress test session (FR-TST-06)
  const { data: activeTest } = await admin
    .from("test_sessions")
    .select("id")
    .eq("student_id", ctx.userId)
    .eq("status", "in_progress")
    .limit(1)
    .maybeSingle();

  if (activeTest) {
    return apiError(
      403,
      "FORBIDDEN",
      "Petunjuk dinonaktifkan selama sesi tes penelitian berlangsung."
    );
  }

  const { data: question } = await admin
    .from("questions")
    .select("id, purpose, module_id")
    .eq("id", questionId)
    .maybeSingle();

  if (!question) {
    return apiError(404, "NOT_FOUND", "Soal tidak ditemukan.");
  }
  if (question.purpose === "test") {
    return apiError(
      403,
      "FORBIDDEN",
      "Soal tes penelitian tidak menyediakan petunjuk."
    );
  }

  const [{ data: hints }, { data: openedEvents }] = await Promise.all([
    admin
      .from("question_hints")
      .select("level, hint_text")
      .eq("question_id", questionId)
      .order("level", { ascending: true }),
    admin
      .from("app_events")
      .select("payload")
      .eq("type", "hint_opened")
      .contains("payload", { student_id: ctx.userId, question_id: questionId }),
  ]);

  const hintList = hints ?? [];
  if (hintList.length === 0) {
    return apiError(404, "NOT_FOUND", "Petunjuk belum tersedia untuk soal ini.");
  }

  const openedLevels = new Set(
    (openedEvents ?? [])
      .map((ev) => Number((ev.payload as { level?: number })?.level))
      .filter((n) => Number.isFinite(n))
  );

  const nextHint = hintList.find((h) => !openedLevels.has(h.level));
  if (!nextHint) {
    const lastHint = hintList[hintList.length - 1];
    return apiSuccess({
      level: lastHint.level,
      hint_text: lastHint.hint_text,
      remaining: 0,
      opened_hints: hintList,
    });
  }

  await admin.from("app_events").insert({
    level: "info",
    type: "hint_opened",
    payload: {
      student_id: ctx.userId,
      question_id: questionId,
      level: nextHint.level,
    },
  });

  openedLevels.add(nextHint.level);
  const openedHints = hintList.filter((h) => openedLevels.has(h.level));
  const remaining = Math.max(0, hintList.length - openedHints.length);

  return apiSuccess({
    level: nextHint.level,
    hint_text: nextHint.hint_text,
    remaining,
    opened_hints: openedHints,
  });
}
