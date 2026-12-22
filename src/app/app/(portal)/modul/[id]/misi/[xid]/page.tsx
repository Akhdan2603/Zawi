import { notFound, redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getStudentModulesSummary } from "@/lib/server/student-data";
import {
  QuestionRunnerClient,
  type RunnerQuestionItem,
} from "@/components/student/QuestionRunnerClient";
import type { QuestionStimulus } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function MissionPage({
  params,
}: {
  params: Promise<{ id: string; xid: string }>;
}) {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/masuk");
  if (ctx.accountType === "kontrol") redirect("/app");

  const { id: moduleId, xid: missionId } = await params;
  const admin = createSupabaseAdminClient();

  const { data: mission } = await admin
    .from("missions")
    .select("id, module_id, title, scenario")
    .eq("id", missionId)
    .eq("module_id", moduleId)
    .maybeSingle();

  if (!mission) notFound();

  const { modules } = await getStudentModulesSummary(ctx);
  const mod = modules.find((m) => m.id === moduleId);
  if (!mod || !mod.learning_unlocked) {
    redirect(`/app/modul/${moduleId}`);
  }

  const { data: questions } = await admin
    .from("questions")
    .select(
      "id, stem, stimulus, answer_type, base_xp, science_indicators(code, name), question_options(id, label, option_text), question_hints(level)"
    )
    .eq("mission_id", missionId)
    .eq("purpose", "mission")
    .order("created_at", { ascending: true });

  const qIds = (questions ?? []).map((q) => q.id);
  const [{ data: attempts }, { data: hintEvents }] = await Promise.all([
    qIds.length > 0
      ? admin
          .from("attempts")
          .select("question_id, is_correct")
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

  const runnerQuestions: RunnerQuestionItem[] = (questions ?? []).map((q) => {
    const qAttempts = (attempts ?? []).filter((a) => a.question_id === q.id);
    const openedHintsCount = (hintEvents ?? []).filter(
      (ev) => (ev.payload as { question_id?: string })?.question_id === q.id
    ).length;
    const hintsTotal = Array.isArray(q.question_hints)
      ? q.question_hints.length
      : 0;
    const ind = q.science_indicators as unknown as {
      code: string;
      name: string;
    } | null;

    return {
      id: q.id,
      stem: q.stem,
      stimulus: q.stimulus as QuestionStimulus | null,
      answer_type: q.answer_type,
      base_xp: q.base_xp,
      indicator: ind,
      options: (q.question_options ?? [])
        .slice()
        .sort((a, b) => a.label.localeCompare(b.label))
        .map((o) => ({ id: o.id, label: o.label, text: o.option_text })),
      hints_total: hintsTotal,
      hints_opened: Math.min(hintsTotal, openedHintsCount),
      attempts_count: qAttempts.length,
      solved: qAttempts.some((a) => a.is_correct),
    };
  });

  return (
    <QuestionRunnerClient
      mode="mission"
      moduleId={moduleId}
      title={mission.title}
      scenario={mission.scenario}
      questions={runnerQuestions}
    />
  );
}
