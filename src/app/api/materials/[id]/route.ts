import { apiError, apiSuccess } from "@/lib/api/response";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getStudentModulesSummary } from "@/lib/server/student-data";
import { RESEARCH_CONFIG } from "@/lib/config/research";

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
      "Akun kelas kontrol tidak memiliki akses materi pembelajaran."
    );
  }

  const { id: materialId } = await context.params;
  const admin = createSupabaseAdminClient();

  const { data: material } = await admin
    .from("materials")
    .select(
      "id, module_id, type, title, content, embed_url, is_required, is_visible, order_no"
    )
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
      mod?.lock_reason ?? "Modul ini belum terbuka untuk akun Anda."
    );
  }

  // Record opening timestamp for minimum dwell time check (no PII stored)
  const { data: existingOpen } = await admin
    .from("app_events")
    .select("created_at")
    .eq("type", "material_opened")
    .contains("payload", { student_id: ctx.userId, material_id: materialId })
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!existingOpen) {
    await admin.from("app_events").insert({
      level: "info",
      type: "material_opened",
      payload: { student_id: ctx.userId, material_id: materialId },
    });
  }

  return apiSuccess({
    ...material,
    completed: completedMaterialIds.has(material.id),
    min_dwell_seconds: RESEARCH_CONFIG.learning.minMaterialDwellSeconds,
    opened_at: existingOpen?.created_at ?? new Date().toISOString(),
  });
}
