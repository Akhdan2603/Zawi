import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { AuthContext } from "@/lib/auth/session";
import {
  computeModulesStatus,
  type ComputedModuleSummary,
  type ModuleProgressInput,
} from "@/lib/domain/modules";

export async function getStudentModulesSummary(ctx: AuthContext): Promise<{
  modules: ComputedModuleSummary[];
  completedMaterialIds: Set<string>;
  completedMissionIds: Set<string>;
}> {
  const admin = createSupabaseAdminClient();

  const [
    { data: modulesRows },
    { data: materialsRows },
    { data: missionsRows },
    { data: matProgRows },
    { data: misProgRows },
    { data: testSessionRows },
    { data: overrideRows },
  ] = await Promise.all([
    admin
      .from("modules")
      .select("id, title, learning_objective, order_no, is_published")
      .eq("is_published", true)
      .order("order_no", { ascending: true }),
    admin
      .from("materials")
      .select("id, module_id, is_required, is_visible")
      .eq("is_visible", true)
      .eq("is_required", true),
    admin
      .from("missions")
      .select("id, module_id, is_required")
      .eq("is_required", true),
    admin
      .from("material_progress")
      .select("material_id")
      .eq("student_id", ctx.userId),
    admin
      .from("mission_progress")
      .select("mission_id, status")
      .eq("student_id", ctx.userId)
      .eq("status", "completed"),
    admin
      .from("test_sessions")
      .select("module_id, type, status")
      .eq("student_id", ctx.userId),
    admin
      .from("app_events")
      .select("payload")
      .eq("type", "module_unlock_override")
      .contains("payload", { student_id: ctx.userId }),
  ]);

  const matByMod = new Map<string, string[]>();
  for (const row of materialsRows ?? []) {
    const arr = matByMod.get(row.module_id) ?? [];
    arr.push(row.id);
    matByMod.set(row.module_id, arr);
  }

  const misByMod = new Map<string, string[]>();
  for (const row of missionsRows ?? []) {
    const arr = misByMod.get(row.module_id) ?? [];
    arr.push(row.id);
    misByMod.set(row.module_id, arr);
  }

  const inputs: ModuleProgressInput[] = (modulesRows ?? []).map((m) => ({
    id: m.id,
    title: m.title,
    learning_objective: m.learning_objective,
    order_no: m.order_no,
    is_published: m.is_published,
    requiredMaterialIds: matByMod.get(m.id) ?? [],
    requiredMissionIds: misByMod.get(m.id) ?? [],
  }));

  const completedMaterialIds = new Set(
    (matProgRows ?? []).map((r) => r.material_id as string)
  );
  const completedMissionIds = new Set(
    (misProgRows ?? []).map((r) => r.mission_id as string)
  );
  const manualUnlockedModuleIds = new Set(
    (overrideRows ?? [])
      .map((r) => (r.payload as { module_id?: string })?.module_id)
      .filter((v): v is string => typeof v === "string")
  );

  const accountType =
    ctx.accountType === "teacher" ? "umum" : ctx.accountType;

  const computed = computeModulesStatus({
    modules: inputs,
    completedMaterialIds,
    completedMissionIds,
    testSessions: (testSessionRows ?? []) as Array<{
      module_id: string;
      type: "pretest" | "posttest";
      status: "in_progress" | "submitted";
    }>,
    manualUnlockedModuleIds,
    accountType,
  });

  return {
    modules: computed,
    completedMaterialIds,
    completedMissionIds,
  };
}
