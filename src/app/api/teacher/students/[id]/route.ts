import { apiError, apiSuccess } from "@/lib/api/response";
import { requireTeacherApi } from "@/lib/auth/teacher-guard";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { computeLevelFromXp } from "@/lib/domain/gamification";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireTeacherApi();
  if (!guard.ok) return guard.response;

  const { id: studentId } = await context.params;
  const admin = createSupabaseAdminClient();

  const { data: student } = await admin
    .from("profiles")
    .select("id, anon_code, full_name, cohort_id, consent_at, consent_version, cohorts(name, group_type)")
    .eq("id", studentId)
    .eq("role", "student")
    .maybeSingle();

  if (!student) {
    return apiError(404, "NOT_FOUND", "Siswa tidak ditemukan.");
  }

  const [
    { data: xpRows },
    { data: testSessions },
    { data: missionProgs },
    { data: materialProgs },
    { data: attempts },
    { data: chatSessions },
  ] = await Promise.all([
    admin.from("xp_transactions").select("xp").eq("student_id", studentId),
    admin
      .from("test_sessions")
      .select("id, module_id, type, form, status, score, submitted_at, modules(title)")
      .eq("student_id", studentId),
    admin
      .from("mission_progress")
      .select("mission_id, status, best_score, missions(title, module_id)")
      .eq("student_id", studentId),
    admin
      .from("material_progress")
      .select("material_id, completed_at")
      .eq("student_id", studentId),
    admin
      .from("attempts")
      .select("id, question_id, is_correct, hints_used, attempt_no, created_at, test_session_id, questions(stem, module_id, purpose)")
      .eq("student_id", studentId)
      .order("created_at", { ascending: false })
      .limit(50),
    admin
      .from("chat_sessions")
      .select("id")
      .eq("student_id", studentId),
  ]);

  const chatSessionIds = (chatSessions ?? []).map((s) => s.id);
  const { data: chatTopicRows } =
    chatSessionIds.length > 0
      ? await admin
          .from("chat_messages")
          .select("topic_tag")
          .in("session_id", chatSessionIds)
          .eq("role", "user")
      : { data: [] };

  const topicMap = new Map<string, number>();
  for (const row of chatTopicRows ?? []) {
    const tag = row.topic_tag || "umum";
    topicMap.set(tag, (topicMap.get(tag) ?? 0) + 1);
  }

  const totalXp = (xpRows ?? []).reduce((s, r) => s + (r.xp ?? 0), 0);

  return apiSuccess({
    student: {
      ...student,
      xp: totalXp,
      level: computeLevelFromXp(totalXp),
    },
    materials_completed_count: materialProgs?.length ?? 0,
    missions: missionProgs ?? [],
    test_sessions: testSessions ?? [],
    recent_attempts: attempts ?? [],
    chat_topics: [...topicMap.entries()].map(([topic_tag, count]) => ({
      topic_tag,
      count,
    })),
  });
}
