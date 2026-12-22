import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getStudentModulesSummary } from "@/lib/server/student-data";
import { getStudentDailyQuotaStatus } from "@/lib/ai/quota";
import { ChatbotClient } from "@/components/chat/ChatbotClient";

export const dynamic = "force-dynamic";

export default async function StudentChatPage({
  searchParams,
}: {
  searchParams: Promise<{ moduleId?: string; questionId?: string }>;
}) {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/masuk");
  if (ctx.accountType === "kontrol") redirect("/app");

  const params = await searchParams;
  const admin = createSupabaseAdminClient();
  const accountType = ctx.accountType === "teacher" ? "umum" : ctx.accountType;

  const [{ modules }, quota, { data: activeTest }] = await Promise.all([
    getStudentModulesSummary(ctx),
    getStudentDailyQuotaStatus(ctx.userId, accountType),
    admin
      .from("test_sessions")
      .select("id")
      .eq("student_id", ctx.userId)
      .eq("status", "in_progress")
      .limit(1)
      .maybeSingle(),
  ]);

  let questionStem: string | null = null;
  let resolvedQuestionId: string | null = null;
  let resolvedModuleId =
    params.moduleId ||
    modules.find((m) => m.learning_unlocked)?.id ||
    modules[0]?.id ||
    "";

  if (params.questionId) {
    const { data: q } = await admin
      .from("questions")
      .select("id, module_id, purpose, stem")
      .eq("id", params.questionId)
      .maybeSingle();

    if (q && q.purpose !== "test") {
      resolvedQuestionId = q.id;
      questionStem = q.stem;
      resolvedModuleId = q.module_id;
    }
  }

  return (
    <ChatbotClient
      modules={modules.map((m) => ({
        id: m.id,
        title: m.title,
        learning_unlocked: m.learning_unlocked,
      }))}
      initialModuleId={resolvedModuleId}
      initialQuestionId={resolvedQuestionId}
      initialQuestionStem={questionStem}
      initialQuota={{
        used: quota.used,
        limit: quota.limit,
        remaining: quota.remaining,
        mode: quota.mode,
      }}
      hasActiveTest={Boolean(activeTest)}
    />
  );
}
