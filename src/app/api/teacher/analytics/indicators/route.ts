import { NextRequest } from "next/server";
import { apiSuccess } from "@/lib/api/response";
import { requireTeacherApi } from "@/lib/auth/teacher-guard";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const guard = await requireTeacherApi();
  if (!guard.ok) return guard.response;

  const cohortId = req.nextUrl.searchParams.get("cohort_id");
  const moduleId = req.nextUrl.searchParams.get("module_id");
  const groupType = req.nextUrl.searchParams.get("group_type");

  const admin = createSupabaseAdminClient();
  let query = admin
    .from("v_indicator_scores")
    .select(
      "test_session_id, student_id, module_id, test_type, indicator_code, indicator_name, pct_correct, profiles!inner(cohort_id, cohorts!inner(group_type))"
    );

  if (moduleId) query = query.eq("module_id", moduleId);
  if (cohortId) query = query.eq("profiles.cohort_id", cohortId);
  if (groupType) query = query.eq("profiles.cohorts.group_type", groupType);

  const { data } = await query;
  const buckets = new Map<
    string,
    { indicator: string; name: string; test_type: string; sum: number; count: number }
  >();

  for (const row of data ?? []) {
    const key = `${row.indicator_code}:${row.test_type}`;
    const cur = buckets.get(key) ?? {
      indicator: row.indicator_code,
      name: row.indicator_name,
      test_type: row.test_type,
      sum: 0,
      count: 0,
    };
    cur.sum += Number(row.pct_correct ?? 0);
    cur.count += 1;
    buckets.set(key, cur);
  }

  return apiSuccess({
    indicators: [...buckets.values()].map((b) => ({
      indicator: b.indicator,
      name: b.name,
      test_type: b.test_type,
      n: b.count,
      pct_correct: b.count > 0 ? Math.round((b.sum / b.count) * 10) / 10 : 0,
    })),
  });
}
