import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api/response";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { gradeQuestion } from "@/lib/domain/scoring";

const surveySchema = z.object({
  used_site_outside_class: z.boolean(),
  used_other_ai: z.boolean(),
  study_minutes_outside: z.number().int().min(0).max(2000),
  notes: z.string().trim().max(500).optional().nullable(),
});

const submitBodySchema = z.object({
  survey: surveySchema.optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ sid: string }> }
) {
  const ctx = await getAuthContext();
  if (!ctx) {
    return apiError(401, "UNAUTHORIZED", "Silakan masuk terlebih dahulu.");
  }

  let body: unknown = {};
  try {
    const text = await req.text();
    body = text ? JSON.parse(text) : {};
  } catch {
    return apiError(400, "BAD_REQUEST", "Body JSON tidak valid.");
  }

  const parsed = submitBodySchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      400,
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Data pengiriman tidak valid."
    );
  }

  const { sid } = await context.params;
  const admin = createSupabaseAdminClient();

  const { data: session } = await admin
    .from("test_sessions")
    .select("id, student_id, module_id, type, form, status, score, submitted_at")
    .eq("id", sid)
    .maybeSingle();

  if (!session || session.student_id !== ctx.userId) {
    return apiError(404, "NOT_FOUND", "Sesi tes tidak ditemukan.");
  }

  // Idempotent return if already submitted
  if (session.status === "submitted") {
    return apiSuccess({
      score: session.score ?? 0,
      submitted_at: session.submitted_at,
      already_submitted: true,
    });
  }

  // Posttest requires contamination survey (FR-TST-07)
  if (session.type === "posttest" && !parsed.data.survey) {
    return apiError(
      400,
      "VALIDATION_ERROR",
      "Angket singkat pasca-posttest wajib diisi sebelum mengumpulkan."
    );
  }

  const [{ data: questions }, { data: savedAttempts }] = await Promise.all([
    admin
      .from("questions")
      .select(
        "id, answer_type, numeric_answer, numeric_tolerance, explanation, question_options(id, label, option_text, is_correct, feedback)"
      )
      .eq("module_id", session.module_id)
      .eq("purpose", "test")
      .eq("form", session.form),
    admin
      .from("attempts")
      .select("id, question_id, selected_option_id, answer_text")
      .eq("test_session_id", sid),
  ]);

  const qList = questions ?? [];
  const attemptMap = new Map(
    (savedAttempts ?? []).map((a) => [a.question_id, a])
  );

  let correctCount = 0;

  for (const q of qList) {
    const saved = attemptMap.get(q.id);
    if (!saved) {
      await admin.from("attempts").insert({
        student_id: ctx.userId,
        question_id: q.id,
        test_session_id: sid,
        selected_option_id: null,
        answer_text: null,
        is_correct: false,
        hints_used: 0,
        attempt_no: 1,
      });
      continue;
    }

    const graded = gradeQuestion(
      {
        id: q.id,
        answer_type: q.answer_type,
        numeric_answer: q.numeric_answer,
        numeric_tolerance: q.numeric_tolerance,
        explanation: q.explanation,
        options: q.question_options ?? [],
      },
      {
        selected_option_id: saved.selected_option_id,
        answer_text: saved.answer_text,
      }
    );

    if (graded.isCorrect) correctCount += 1;

    await admin
      .from("attempts")
      .update({ is_correct: graded.isCorrect })
      .eq("id", saved.id);
  }

  const score =
    qList.length > 0 ? Math.round((correctCount / qList.length) * 100) : 0;
  const submittedAt = new Date().toISOString();

  await admin
    .from("test_sessions")
    .update({
      status: "submitted",
      score,
      submitted_at: submittedAt,
    })
    .eq("id", sid);

  if (session.type === "posttest" && parsed.data.survey) {
    await admin.from("test_surveys").upsert(
      {
        test_session_id: sid,
        used_site_outside_class: parsed.data.survey.used_site_outside_class,
        used_other_ai: parsed.data.survey.used_other_ai,
        study_minutes_outside: parsed.data.survey.study_minutes_outside,
        notes: parsed.data.survey.notes ?? null,
      },
      { onConflict: "test_session_id" }
    );
  }

  return apiSuccess({
    score,
    submitted_at: submittedAt,
    already_submitted: false,
  });
}
