import { notFound, redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getStudentModulesSummary } from "@/lib/server/student-data";
import { RESEARCH_CONFIG } from "@/lib/config/research";
import { MaterialViewerClient } from "@/components/student/MaterialViewerClient";

export const dynamic = "force-dynamic";

export default async function MaterialPage({
  params,
}: {
  params: Promise<{ id: string; mid: string }>;
}) {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/masuk");
  if (ctx.accountType === "kontrol") redirect("/app");

  const { id: moduleId, mid: materialId } = await params;
  const admin = createSupabaseAdminClient();

  const { data: material } = await admin
    .from("materials")
    .select("id, module_id, type, title, content, embed_url, is_required, is_visible, order_no")
    .eq("id", materialId)
    .eq("module_id", moduleId)
    .maybeSingle();

  if (!material || !material.is_visible) {
    notFound();
  }

  const { modules, completedMaterialIds } = await getStudentModulesSummary(ctx);
  const mod = modules.find((m) => m.id === moduleId);
  if (!mod || !mod.learning_unlocked) {
    redirect(`/app/modul/${moduleId}`);
  }

  const [{ data: siblings }, { data: existingOpen }] = await Promise.all([
    admin
      .from("materials")
      .select("id, order_no")
      .eq("module_id", moduleId)
      .eq("is_visible", true)
      .order("order_no", { ascending: true }),
    admin
      .from("app_events")
      .select("created_at")
      .eq("type", "material_opened")
      .contains("payload", { student_id: ctx.userId, material_id: materialId })
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  let openedAtIso = existingOpen?.created_at;
  if (!openedAtIso) {
    openedAtIso = new Date().toISOString();
    await admin.from("app_events").insert({
      level: "info",
      type: "material_opened",
      payload: { student_id: ctx.userId, material_id: materialId },
    });
  }

  const list = siblings ?? [];
  const currentIdx = list.findIndex((s) => s.id === materialId);
  const nextMaterialId =
    currentIdx >= 0 && currentIdx + 1 < list.length
      ? list[currentIdx + 1].id
      : null;

  return (
    <MaterialViewerClient
      moduleId={moduleId}
      moduleTitle={mod.title}
      material={material}
      initialCompleted={completedMaterialIds.has(material.id)}
      minDwellSeconds={RESEARCH_CONFIG.learning.minMaterialDwellSeconds}
      openedAtIso={openedAtIso}
      nextMaterialId={nextMaterialId}
    />
  );
}
