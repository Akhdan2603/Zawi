import { NextRequest } from "next/server";
import { requireTeacherApi } from "@/lib/auth/teacher-guard";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { computeLevelFromXp } from "@/lib/domain/gamification";
import { buildResearchCsv, type ResearchCsvRow } from "@/lib/domain/csv-export";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const guard = await requireTeacherApi();
  if (!guard.ok) return guard.response;

  const cohortId = req.nextUrl.searchParams.get("cohort_id");
  const moduleId = req.nextUrl.searchParams.get("module_id");

  const admin = createSupabaseAdminClient();

  let nGainQuery = admin.from("v_n_gain").select("*");
  if (cohortId) nGainQuery = nGainQuery.eq("cohort_id", cohortId);
  if (moduleId) nGainQuery = nGainQuery.eq("module_id", moduleId);

  const [
    { data: nGainRows },
    { data: indicatorRows },
    { data: xpRows },
    { data: attemptRows },
    { data: surveyRows },
    { data: chatSessions },
    { data: testSessions },
  ] = await Promise.all([
    nGainQuery,
    admin
      .from("v_indicator_scores")
      .select("student_id, module_id, test_type, indicator_code, pct_correct")
      .eq("test_type", "posttest"),
    admin.from("xp_transactions").select("student_id, xp"),
    admin.from("attempts").select("student_id, hints_used"),
    admin
      .from("test_surveys")
      .select(
        "test_session_id, used_site_outside_class, used_other_ai, study_minutes_outside"
      ),
    admin.from("chat_sessions").select("id, student_id"),
    admin
      .from("test_sessions")
      .select("id, student_id, module_id, type")
      .eq("type", "posttest")
      .eq("status", "submitted"),
  ]);

  const xpMap = new Map<string, number>();
  for (const r of xpRows ?? []) {
    xpMap.set(r.student_id, (xpMap.get(r.student_id) ?? 0) + (r.xp ?? 0));
  }

  const hintsMap = new Map<string, number>();
  for (const a of attemptRows ?? []) {
    hintsMap.set(
      a.student_id,
      (hintsMap.get(a.student_id) ?? 0) + (a.hints_used ?? 0)
    );
  }

  const chatSessionToStudent = new Map<string, string>();
  for (const cs of chatSessions ?? []) {
    chatSessionToStudent.set(cs.id, cs.student_id);
  }

  const chatCountsByStudent = new Map<string, number>();
  if ((chatSessions ?? []).length > 0) {
    const { data: msgs } = await admin
      .from("chat_messages")
      .select("session_id")
      .eq("role", "user");
    for (const m of msgs ?? []) {
      const sid = chatSessionToStudent.get(m.session_id);
      if (sid) {
        chatCountsByStudent.set(sid, (chatCountsByStudent.get(sid) ?? 0) + 1);
      }
    }
  }

  const postSessionMap = new Map<string, string>();
  for (const ts of testSessions ?? []) {
    postSessionMap.set(`${ts.student_id}:${ts.module_id}`, ts.id);
  }

  const surveyMap = new Map(
    (surveyRows ?? []).map((s) => [s.test_session_id, s])
  );

  const indMap = new Map<string, number>();
  for (const ind of indicatorRows ?? []) {
    indMap.set(
      `${ind.student_id}:${ind.module_id}:${ind.indicator_code}`,
      Number(ind.pct_correct)
    );
  }

  const csvRows: ResearchCsvRow[] = (nGainRows ?? []).map((r) => {
    const xpTotal = xpMap.get(r.student_id) ?? 0;
    const postSid = postSessionMap.get(`${r.student_id}:${r.module_id}`);
    const survey = postSid ? surveyMap.get(postSid) : undefined;

    return {
      anon_code: r.anon_code,
      cohort_name: r.cohort_name,
      group_type: r.group_type,
      module_id: r.module_id,
      module_title: r.module_title,
      pre_form: r.pre_form,
      post_form: r.post_form,
      pretest: r.pretest,
      posttest: r.posttest,
      n_gain: r.n_gain ?? "",
      ls1_pct: indMap.get(`${r.student_id}:${r.module_id}:LS1`) ?? "",
      ls2_pct: indMap.get(`${r.student_id}:${r.module_id}:LS2`) ?? "",
      ls3_pct: indMap.get(`${r.student_id}:${r.module_id}:LS3`) ?? "",
      xp_total: xpTotal,
      level: computeLevelFromXp(xpTotal),
      hints_used_total: hintsMap.get(r.student_id) ?? 0,
      used_site_outside_class: survey ? survey.used_site_outside_class : "",
      used_other_ai: survey ? survey.used_other_ai : "",
      study_minutes_outside: survey ? survey.study_minutes_outside : "",
      chat_messages_count: chatCountsByStudent.get(r.student_id) ?? 0,
    };
  });

  const csvContent = buildResearchCsv(csvRows);
  const dateStamp = new Date().toISOString().slice(0, 10);

  return new Response(csvContent, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="fisikalab-penelitian-${dateStamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
