import { NextRequest } from "next/server";
import { apiSuccess } from "@/lib/api/response";
import { requireTeacherApi } from "@/lib/auth/teacher-guard";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { computeDescriptiveStats } from "@/lib/domain/ngain";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const guard = await requireTeacherApi();
  if (!guard.ok) return guard.response;

  const cohortId = req.nextUrl.searchParams.get("cohort_id");
  const moduleId = req.nextUrl.searchParams.get("module_id");
  const groupType = req.nextUrl.searchParams.get("group_type");

  const admin = createSupabaseAdminClient();
  let query = admin.from("v_n_gain").select("*");
  if (cohortId) query = query.eq("cohort_id", cohortId);
  if (moduleId) query = query.eq("module_id", moduleId);
  if (groupType) query = query.eq("group_type", groupType);

  const { data: rows } = await query;
  const list = rows ?? [];

  const buildSummary = (subset: typeof list) => {
    const pre = subset.map((r) => Number(r.pretest));
    const post = subset.map((r) => Number(r.posttest));
    const ng = subset
      .filter((r) => r.n_gain !== null)
      .map((r) => Number(r.n_gain));
    const preStats = computeDescriptiveStats(pre);
    const postStats = computeDescriptiveStats(post);
    const ngStats = computeDescriptiveStats(ng);

    return {
      n: subset.length,
      n_valid_ngain: ng.length,
      mean_pre: preStats.mean,
      mean_post: postStats.mean,
      mean_ngain: ngStats.mean,
      sd_ngain: ngStats.sd,
    };
  };

  return apiSuccess({
    rows: list,
    summary: buildSummary(list),
    by_group: {
      treatment: buildSummary(list.filter((r) => r.group_type === "treatment")),
      control: buildSummary(list.filter((r) => r.group_type === "control")),
    },
  });
}
