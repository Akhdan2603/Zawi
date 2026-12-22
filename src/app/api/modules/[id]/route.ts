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

  const { id: moduleId } = await context.params;
  const { modules, completedMaterialIds } = await getStudentModulesSummary(ctx);
  const modSummary = modules.find((m) => m.id === moduleId);

  if (!modSummary) {
    return apiError(404, "NOT_FOUND", "Modul tidak ditemukan.");
  }

  const admin = createSupabaseAdminClient();

  const [{ data: sessions }, { data: windows }] = await Promise.all([
    admin
      .from("test_sessions")
      .select("id, type, form, status, score, started_at, submitted_at")
      .eq("student_id", ctx.userId)
      .eq("module_id", moduleId),
    ctx.cohortId
      ? admin
          .from("cohort_test_windows")
          .select("id, type, opens_at, closes_at")
          .eq("cohort_id", ctx.cohortId)
          .eq("module_id", moduleId)
      : Promise.resolve({ data: [] }),
  ]);

  const pretestSession = (sessions ?? []).find((s) => s.type === "pretest") ?? null;
  const posttestSession = (sessions ?? []).find((s) => s.type === "posttest") ?? null;
  const pretestWindow = (windows ?? []).find((w) => w.type === "pretest") ?? null;
  const posttestWindow = (windows ?? []).find((w) => w.type === "posttest") ?? null;

  if (ctx.accountType === "kontrol") {
    return apiSuccess({
      module: modSummary,
      materials: [],
      missions: [],
      practice_count: 0,
      tests: {
        pretest: pretestSession,
        posttest: posttestSession,
        windows: { pretest: pretestWindow, posttest: posttestWindow },
      },
    });
  }

  const [{ data: materials }, { data: missions }, { data: missionProgs }, { count: practiceCount }] =
    await Promise.all([
      admin
        .from("materials")
        .select("id, type, title, is_required, order_no")
        .eq("module_id", moduleId)
        .eq("is_visible", true)
        .order("order_no", { ascending: true }),
      admin
        .from("missions")
        .select("id, title, scenario, xp_reward, is_required, order_no")
        .eq("module_id", moduleId)
        .order("order_no", { ascending: true }),
      admin
        .from("mission_progress")
        .select("mission_id, status, best_score")
        .eq("student_id", ctx.userId),
      admin
        .from("questions")
        .select("id", { count: "exact", head: true })
        .eq("module_id", moduleId)
        .eq("purpose", "practice"),
    ]);

  const misProgMap = new Map(
    (missionProgs ?? []).map((p) => [p.mission_id, p])
  );

  return apiSuccess({
    module: modSummary,
    materials: (materials ?? []).map((mat) => ({
      ...mat,
      completed: completedMaterialIds.has(mat.id),
    })),
    missions: (missions ?? []).map((mis) => {
      const prog = misProgMap.get(mis.id);
      return {
        ...mis,
        status: prog?.status ?? (modSummary.learning_unlocked ? "in_progress" : "locked"),
        best_score: prog?.best_score ?? 0,
      };
    }),
    practice_count: practiceCount ?? 0,
    tests: {
      pretest: pretestSession,
      posttest: posttestSession,
      windows: { pretest: pretestWindow, posttest: posttestWindow },
    },
  });
}
