import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireTeacherApi } from "@/lib/auth/teacher-guard";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const moveCohortSchema = z.object({
  cohort_id: z.string().uuid().nullable(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireTeacherApi();
  if (!guard.ok) return guard.response;

  const { id: studentId } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError(400, "BAD_REQUEST", "Body JSON tidak valid.");
  }

  const parsed = moveCohortSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(400, "VALIDATION_ERROR", "ID kelas tidak valid.");
  }

  const admin = createSupabaseAdminClient();
  const { data: student } = await admin
    .from("profiles")
    .select("id, anon_code, cohort_id")
    .eq("id", studentId)
    .eq("role", "student")
    .maybeSingle();

  if (!student) {
    return apiError(404, "NOT_FOUND", "Siswa tidak ditemukan.");
  }

  const { error } = await admin
    .from("profiles")
    .update({ cohort_id: parsed.data.cohort_id })
    .eq("id", studentId);

  if (error) {
    return apiError(500, "INTERNAL_ERROR", "Gagal memindahkan kelas siswa.");
  }

  await admin.from("app_events").insert({
    level: "info",
    type: "student_cohort_moved",
    payload: {
      anon_code: student.anon_code,
      from_cohort_id: student.cohort_id,
      to_cohort_id: parsed.data.cohort_id,
      by_teacher_id: guard.ctx.userId,
    },
  });

  return apiSuccess({ ok: true, cohort_id: parsed.data.cohort_id });
}
