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

  const admin = createSupabaseAdminClient();
  let query = admin
    .from("test_surveys")
    .select(
      "used_site_outside_class, used_other_ai, study_minutes_outside, test_sessions!inner(module_id, profiles!inner(cohort_id, cohorts!inner(group_type)))"
    );

  if (moduleId) query = query.eq("test_sessions.module_id", moduleId);
  if (cohortId) query = query.eq("test_sessions.profiles.cohort_id", cohortId);

  const { data } = await query;
  const rows = data ?? [];

  let outsideControlCount = 0;
  let outsideAnyCount = 0;
  let otherAiCount = 0;
  let totalMinutes = 0;

  for (const r of rows) {
    const sess = r.test_sessions as unknown as {
      profiles?: { cohorts?: { group_type?: string } };
    };
    const groupType = sess?.profiles?.cohorts?.group_type;
    if (r.used_site_outside_class) {
      outsideAnyCount += 1;
      if (groupType === "control") outsideControlCount += 1;
    }
    if (r.used_other_ai) otherAiCount += 1;
    totalMinutes += Number(r.study_minutes_outside ?? 0);
  }

  return apiSuccess({
    total_responses: rows.length,
    used_site_outside_class: outsideAnyCount,
    control_used_site_outside_class: outsideControlCount,
    used_other_ai: otherAiCount,
    avg_study_minutes_outside:
      rows.length > 0 ? Math.round(totalMinutes / rows.length) : 0,
  });
}
