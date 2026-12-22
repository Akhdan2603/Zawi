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
      "Akun kelas kontrol tidak memiliki akses misi pembelajaran."
    );
  }

  const { id: missionId } = await context.params;
  const admin = createSupabaseAdminClient();

  const { data: mission } = await admin
    .from("missions")
    .select("id, module_id, title, scenario, xp_reward, is_required, order_no")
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

  const [{ count: questionCount }, { data: progress }] = await Promise.all([
    admin
      .from("questions")
      .select("id", { count: "exact", head: true })
      .eq("mission_id", missionId)
      .eq("purpose", "mission"),
    admin
      .from("mission_progress")
      .select("status, best_score, completed_at")
      .eq("student_id", ctx.userId)
      .eq("mission_id", missionId)
      .maybeSingle(),
  ]);

  return apiSuccess({
    ...mission,
    question_count: questionCount ?? 0,
    progress: progress ?? { status: "in_progress", best_score: 0, completed_at: null },
  });
}
