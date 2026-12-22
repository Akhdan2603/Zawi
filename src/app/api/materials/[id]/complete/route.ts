import { apiError, apiSuccess } from "@/lib/api/response";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getStudentModulesSummary } from "@/lib/server/student-data";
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
      "Akun kelas kontrol tidak memiliki akses materi pembelajaran."
    );
  }

  const { id: materialId } = await context.params;
  const admin = createSupabaseAdminClient();

  const { data: material } = await admin
    .from("materials")
    .select("id, module_id, is_visible")
    .eq("id", materialId)
    .maybeSingle();

  if (!material || !material.is_visible) {
    return apiError(404, "NOT_FOUND", "Materi tidak ditemukan.");
  }

  const { modules, completedMaterialIds } = await getStudentModulesSummary(ctx);
  const mod = modules.find((m) => m.id === material.module_id);
  if (!mod || !mod.learning_unlocked) {
    return apiError(
      403,
      "FORBIDDEN",
      mod?.lock_reason ?? "Modul ini belum terbuka."
    );
  }

  if (completedMaterialIds.has(materialId)) {
    return apiSuccess({ completed: true, xp: 0, already_completed: true });
  }

  // Enforce minimum dwell time since material_opened (Section 9.2/9.5 & 19.2 PDF)
  const { data: openedEvent } = await admin
    .from("app_events")
    .select("created_at")
    .eq("type", "material_opened")
    .contains("payload", { student_id: ctx.userId, material_id: materialId })
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!openedEvent) {
    return apiError(
      400,
      "BAD_REQUEST",
      "Silakan baca materi terlebih dahulu sebelum menandai selesai."
    );
  }

  const elapsedSeconds =
    (Date.now() - new Date(openedEvent.created_at).getTime()) / 1000;
  const minDwell = RESEARCH_CONFIG.learning.minMaterialDwellSeconds;

  if (elapsedSeconds < minDwell) {
    const remaining = Math.ceil(minDwell - elapsedSeconds);
    return apiError(
      400,
      "VALIDATION_ERROR",
      `Mohon pelajari materi minimal ${minDwell} detik (${remaining} detik tersisa).`
    );
  }

  await admin.from("material_progress").upsert(
    {
      student_id: ctx.userId,
      material_id: materialId,
      completed_at: new Date().toISOString(),
    },
    { onConflict: "student_id,material_id" }
  );

  const xpAmount = RESEARCH_CONFIG.gamification.materialCompletionXp;
  const { data: xpInserted } = await admin.rpc("fn_award_xp", {
    p_student_id: ctx.userId,
    p_source_type: "material",
    p_source_id: materialId,
    p_xp: xpAmount,
  });

  return apiSuccess({
    completed: true,
    xp: xpInserted ? xpAmount : 0,
    already_completed: false,
  });
}
