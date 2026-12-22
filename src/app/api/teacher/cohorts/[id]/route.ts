import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireTeacherApi } from "@/lib/auth/teacher-guard";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const updateCohortSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  is_active: z.boolean().optional(),
  group_type: z.enum(["treatment", "control"]).optional(),
});

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireTeacherApi();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError(400, "BAD_REQUEST", "Body JSON tidak valid.");
  }

  const parsed = updateCohortSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(400, "VALIDATION_ERROR", "Data pembaruan kelas tidak valid.");
  }

  const admin = createSupabaseAdminClient();
  if (parsed.data.group_type) {
    const { count } = await admin
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("cohort_id", id);

    if ((count ?? 0) > 0) {
      return apiError(
        409,
        "CONFLICT",
        "Jenis kelompok tidak dapat diubah setelah ada siswa bergabung."
      );
    }
  }

  const { data, error } = await admin
    .from("cohorts")
    .update(parsed.data)
    .eq("id", id)
    .select("*")
    .single();

  if (error || !data) {
    return apiError(404, "NOT_FOUND", "Kelas tidak ditemukan.");
  }

  return apiSuccess({ cohort: data });
}
