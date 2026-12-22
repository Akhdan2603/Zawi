import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api/response";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const autosaveSchema = z.object({
  question_id: z.string().uuid(),
  selected_option_id: z.string().uuid().optional().nullable(),
  answer_text: z.string().trim().max(100).optional().nullable(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ sid: string }> }
) {
  const ctx = await getAuthContext();
  if (!ctx) {
    return apiError(401, "UNAUTHORIZED", "Silakan masuk terlebih dahulu.");
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError(400, "BAD_REQUEST", "Body JSON tidak valid.");
  }

  const parsed = autosaveSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(400, "VALIDATION_ERROR", "Format autosave tidak valid.");
  }

  const { sid } = await context.params;
  const admin = createSupabaseAdminClient();

  const { data: session } = await admin
    .from("test_sessions")
    .select("id, student_id, module_id, type, form, status")
    .eq("id", sid)
    .maybeSingle();

  if (!session || session.student_id !== ctx.userId) {
    return apiError(404, "NOT_FOUND", "Sesi tes tidak ditemukan.");
  }

  if (session.status !== "in_progress") {
    return apiError(409, "CONFLICT", "Sesi tes sudah dikumpulkan.");
  }

  if (ctx.cohortId) {
    const { data: win } = await admin
      .from("cohort_test_windows")
      .select("closes_at")
      .eq("cohort_id", ctx.cohortId)
      .eq("module_id", session.module_id)
      .eq("type", session.type)
      .maybeSingle();

    if (win && Date.now() > new Date(win.closes_at).getTime() + 120_000) {
      return apiError(403, "FORBIDDEN", "Waktu pengerjaan tes telah berakhir.");
    }
  }

  const { data: question } = await admin
    .from("questions")
    .select("id, answer_type")
    .eq("id", parsed.data.question_id)
    .eq("module_id", session.module_id)
    .eq("purpose", "test")
    .eq("form", session.form)
    .maybeSingle();

  if (!question) {
    return apiError(404, "NOT_FOUND", "Soal tidak termasuk dalam sesi tes ini.");
  }

  const { data: existingAttempt } = await admin
    .from("attempts")
    .select("id")
    .eq("test_session_id", sid)
    .eq("question_id", question.id)
    .maybeSingle();

  const payload = {
    selected_option_id:
      question.answer_type === "mcq"
        ? parsed.data.selected_option_id ?? null
        : null,
    answer_text:
      question.answer_type === "numeric"
        ? parsed.data.answer_text ?? null
        : null,
    is_correct: false, // Graded strictly on submit
    hints_used: 0,
    attempt_no: 1,
  };

  if (existingAttempt) {
    await admin.from("attempts").update(payload).eq("id", existingAttempt.id);
  } else {
    await admin.from("attempts").insert({
      student_id: ctx.userId,
      question_id: question.id,
      test_session_id: sid,
      ...payload,
    });
  }

  return apiSuccess({ saved: true });
}
