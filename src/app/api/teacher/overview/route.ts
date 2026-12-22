import { apiSuccess } from "@/lib/api/response";
import { requireTeacherApi } from "@/lib/auth/teacher-guard";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { computeDescriptiveStats } from "@/lib/domain/ngain";
import { RESEARCH_CONFIG } from "@/lib/config/research";

export const dynamic = "force-dynamic";

export async function GET() {
  const guard = await requireTeacherApi();
  if (!guard.ok) return guard.response;

  const admin = createSupabaseAdminClient();
  const todayStr = new Date().toISOString().slice(0, 10);

  const [
    { data: cohorts },
    { data: students },
    { data: windows },
    { data: nGainRows },
    { data: aiUsage },
    { data: testQuestions },
  ] = await Promise.all([
    admin.from("cohorts").select("id, name, group_type, join_code, is_active"),
    admin.from("profiles").select("id, cohort_id").eq("role", "student"),
    admin
      .from("cohort_test_windows")
      .select("id, cohort_id, module_id, type, opens_at, closes_at"),
    admin.from("v_n_gain").select("group_type, n_gain"),
    admin.from("ai_usage_daily").select("provider, requests, tokens_total").eq("day", todayStr),
    admin.from("questions").select("id, form, pair_key").eq("purpose", "test"),
  ]);

  const studentCounts = new Map<string, number>();
  let publicStudents = 0;
  for (const s of students ?? []) {
    if (s.cohort_id) {
      studentCounts.set(s.cohort_id, (studentCounts.get(s.cohort_id) ?? 0) + 1);
    } else {
      publicStudents += 1;
    }
  }

  // Unpaired test questions warning
  const pairForms = new Map<string, Set<string>>();
  for (const q of testQuestions ?? []) {
    if (!q.pair_key || !q.form) continue;
    const set = pairForms.get(q.pair_key) ?? new Set<string>();
    set.add(q.form);
    pairForms.set(q.pair_key, set);
  }
  const unpairedCount = [...pairForms.values()].filter(
    (s) => !(s.has("A") && s.has("B"))
  ).length;

  const now = Date.now();
  const openWindowsCount = (windows ?? []).filter(
    (w) =>
      new Date(w.opens_at).getTime() <= now &&
      new Date(w.closes_at).getTime() >= now
  ).length;

  const treatmentNGains = (nGainRows ?? [])
    .filter((r) => r.group_type === "treatment" && r.n_gain !== null)
    .map((r) => Number(r.n_gain));
  const controlNGains = (nGainRows ?? [])
    .filter((r) => r.group_type === "control" && r.n_gain !== null)
    .map((r) => Number(r.n_gain));

  const aiRequestsToday = (aiUsage ?? []).reduce((s, r) => s + (r.requests ?? 0), 0);
  const aiTokensToday = (aiUsage ?? []).reduce((s, r) => s + (r.tokens_total ?? 0), 0);

  return apiSuccess({
    cohorts: (cohorts ?? []).map((c) => ({
      ...c,
      student_count: studentCounts.get(c.id) ?? 0,
    })),
    public_students_count: publicStudents,
    open_windows_count: openWindowsCount,
    unpaired_test_questions_count: unpairedCount,
    ngain_summary: {
      treatment: computeDescriptiveStats(treatmentNGains),
      control: computeDescriptiveStats(controlNGains),
    },
    ai_usage_today: {
      requests: aiRequestsToday,
      budget_requests: RESEARCH_CONFIG.chatbot.dailyGlobalTurnBudget,
      tokens_total: aiTokensToday,
    },
  });
}
