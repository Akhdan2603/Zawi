import { apiError, apiSuccess } from "@/lib/api/response";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { sanitizeQuestionForStudent } from "@/lib/domain/scoring";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ sid: string }> }
) {
  const ctx = await getAuthContext();
  if (!ctx) {
    return apiError(401, "UNAUTHORIZED", "Silakan masuk terlebih dahulu.");
  }

  const { sid } = await context.params;
  const admin = createSupabaseAdminClient();

  const { data: session } = await admin
    .from("test_sessions")
    .select("id, student_id, module_id, type, form, status, started_at, modules(title)")
    .eq("id", sid)
    .maybeSingle();

  if (!session || session.student_id !== ctx.userId) {
    return apiError(404, "NOT_FOUND", "Sesi tes tidak ditemukan.");
  }

  if (session.status === "submitted") {
    return apiError(409, "CONFLICT", "Sesi tes ini sudah dikirim.");
  }

  const [{ data: questions }, { data: savedAttempts }] = await Promise.all([
    admin
      .from("questions")
      .select(
        "id, stem, stimulus, answer_type, question_options(id, label, option_text)"
      )
      .eq("module_id", session.module_id)
      .eq("purpose", "test")
      .eq("form", session.form)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true }),
    admin
      .from("attempts")
      .select("question_id, selected_option_id, answer_text")
      .eq("test_session_id", sid),
  ]);

  const savedMap = new Map(
    (savedAttempts ?? []).map((a) => [
      a.question_id,
      {
        selected_option_id: a.selected_option_id,
        answer_text: a.answer_text,
      },
    ])
  );

  const modObj = session.modules as unknown as { title?: string } | null;

  return apiSuccess({
    session: {
      id: session.id,
      module_id: session.module_id,
      module_title: modObj?.title ?? "Modul",
      type: session.type,
      form: session.form,
      started_at: session.started_at,
    },
    questions: (questions ?? []).map((q) => ({
      ...sanitizeQuestionForStudent({
        id: q.id,
        stem: q.stem,
        stimulus: q.stimulus,
        answer_type: q.answer_type,
        options: q.question_options ?? [],
      }),
      saved_answer: savedMap.get(q.id) ?? null,
    })),
  });
}
