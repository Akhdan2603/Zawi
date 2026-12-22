import { apiError, apiSuccess } from "@/lib/api/response";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getStudentModulesSummary } from "@/lib/server/student-data";

export const dynamic = "force-dynamic";

export async function GET(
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
      "Akun kelas kontrol tidak memiliki akses soal misi."
    );
  }

  const { id: missionId } = await context.params;
  const admin = createSupabaseAdminClient();

  const { data: mission } = await admin
    .from("missions")
    .select("id, module_id, title, scenario, xp_reward")
    .eq("id", missionId)
    .maybeSingle();

  if (!mission) {
    return apiError(404, "NOT_FOUND", "Misi tidak ditemukan.");
  }

  const { modules } = await getStudentModulesSummary(ctx);
  const mod = modules.find((m) => m.id === mission.module_id);
  if (!mod || !mod.learning_unlocked) {
    return apiError(
      403,
      "FORBIDDEN",
      mod?.lock_reason ?? "Modul belum terbuka."
    );
  }

  // Strictly NEVER select is_correct, numeric_answer, numeric_tolerance, or option feedback before answer
  const { data: questions } = await admin
    .from("questions")
    .select(
      "id, stem, stimulus, answer_type, base_xp, indicator_id, science_indicators(code, name), question_options(id, label, option_text), question_hints(level)"
    )
    .eq("mission_id", missionId)
    .eq("purpose", "mission")
    .order("created_at", { ascending: true });

  const qIds = (questions ?? []).map((q) => q.id);
  const [{ data: attempts }, { data: hintEvents }] = await Promise.all([
    qIds.length > 0
      ? admin
          .from("attempts")
          .select("question_id, is_correct, attempt_no, hints_used")
          .eq("student_id", ctx.userId)
          .is("test_session_id", null)
          .in("question_id", qIds)
      : Promise.resolve({ data: [] }),
    qIds.length > 0
      ? admin
          .from("app_events")
          .select("payload")
          .eq("type", "hint_opened")
          .contains("payload", { student_id: ctx.userId })
      : Promise.resolve({ data: [] }),
  ]);

  const sanitized = (questions ?? []).map((q) => {
    const qAttempts = (attempts ?? []).filter((a) => a.question_id === q.id);
    const solved = qAttempts.some((a) => a.is_correct);
    const openedHintsCount = (hintEvents ?? []).filter(
      (ev) => (ev.payload as { question_id?: string })?.question_id === q.id
    ).length;
    const hintsTotal = Array.isArray(q.question_hints)
      ? q.question_hints.length
      : 0;
    const sortedOptions = Array.isArray(q.question_options)
      ? [...q.question_options]
          .sort((a, b) => a.label.localeCompare(b.label))
          .map((o) => ({
            id: o.id,
            label: o.label,
            text: o.option_text,
          }))
      : [];

    return {
      id: q.id,
      stem: q.stem,
      stimulus: q.stimulus,
      answer_type: q.answer_type,
      base_xp: q.base_xp,
      indicator: q.science_indicators,
      options: sortedOptions,
      hints_total: hintsTotal,
      hints_opened: Math.min(hintsTotal, openedHintsCount),
      attempts_count: qAttempts.length,
      solved,
    };
  });

  return apiSuccess({
    mission,
    questions: sanitized,
  });
}
