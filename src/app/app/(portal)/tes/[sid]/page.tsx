import { notFound, redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { sanitizeQuestionForStudent } from "@/lib/domain/scoring";
import { TestRunnerClient } from "@/components/student/TestRunnerClient";
import type { QuestionStimulus } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function TestSessionPage({
  params,
}: {
  params: Promise<{ sid: string }>;
}) {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/masuk");

  const { sid } = await params;
  const admin = createSupabaseAdminClient();

  const { data: session } = await admin
    .from("test_sessions")
    .select(
      "id, student_id, module_id, type, form, status, modules(title)"
    )
    .eq("id", sid)
    .maybeSingle();

  if (!session || session.student_id !== ctx.userId) {
    notFound();
  }

  if (session.status === "submitted") {
    redirect(`/app/tes/${sid}/hasil`);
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

  return (
    <TestRunnerClient
      session={{
        id: session.id,
        module_id: session.module_id,
        module_title: modObj?.title ?? "Modul",
        type: session.type as "pretest" | "posttest",
        form: session.form as "A" | "B",
      }}
      questions={(questions ?? []).map((q) => ({
        ...sanitizeQuestionForStudent({
          id: q.id,
          stem: q.stem,
          stimulus: q.stimulus as QuestionStimulus | null,
          answer_type: q.answer_type,
          options: q.question_options ?? [],
        }),
        saved_answer: savedMap.get(q.id) ?? null,
      }))}
    />
  );
}
