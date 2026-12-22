import { notFound, redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getStudentModulesSummary } from "@/lib/server/student-data";
import { ModuleDetailClient } from "@/components/student/ModuleDetailClient";

export const dynamic = "force-dynamic";

export default async function ModuleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/masuk");

  const { id: moduleId } = await params;
  const { modules, completedMaterialIds } = await getStudentModulesSummary(ctx);
  const modSummary = modules.find((m) => m.id === moduleId);
  if (!modSummary) notFound();

  const admin = createSupabaseAdminClient();
  const [{ data: sessions }, { data: windows }] = await Promise.all([
    admin
      .from("test_sessions")
      .select("id, type, form, status, score")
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

  const pretest = (sessions ?? []).find((s) => s.type === "pretest") ?? null;
  const posttest = (sessions ?? []).find((s) => s.type === "posttest") ?? null;
  const pretestWin = (windows ?? []).find((w) => w.type === "pretest") ?? null;
  const posttestWin = (windows ?? []).find((w) => w.type === "posttest") ?? null;

  const accountType =
    ctx.accountType === "teacher" ? "umum" : ctx.accountType;

  if (accountType === "kontrol") {
    return (
      <ModuleDetailClient
        moduleSummary={modSummary}
        accountType={accountType}
        materials={[]}
        missions={[]}
        practiceCount={0}
        pretest={pretest}
        posttest={posttest}
        windows={{ pretest: pretestWin, posttest: posttestWin }}
      />
    );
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

  return (
    <ModuleDetailClient
      moduleSummary={modSummary}
      accountType={accountType}
      materials={(materials ?? []).map((m) => ({
        ...m,
        completed: completedMaterialIds.has(m.id),
      }))}
      missions={(missions ?? []).map((mis) => ({
        ...mis,
        status:
          misProgMap.get(mis.id)?.status ??
          (modSummary.learning_unlocked ? "in_progress" : "locked"),
        best_score: misProgMap.get(mis.id)?.best_score ?? 0,
      }))}
      practiceCount={practiceCount ?? 0}
      pretest={pretest}
      posttest={posttest}
      windows={{ pretest: pretestWin, posttest: posttestWin }}
    />
  );
}
