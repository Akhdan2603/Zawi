import { apiError, apiSuccess } from "@/lib/api/response";
import { requireTeacherApi } from "@/lib/auth/teacher-guard";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireTeacherApi();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const admin = createSupabaseAdminClient();

  const { data: q } = await admin
    .from("questions")
    .select("id, is_locked")
    .eq("id", id)
    .maybeSingle();

  if (!q) return apiError(404, "NOT_FOUND", "Soal tidak ditemukan.");
  if (q.is_locked) return apiSuccess({ id: q.id, is_locked: true });

  const { error } = await admin
    .from("questions")
    .update({ is_locked: true })
    .eq("id", id);

  if (error) {
    return apiError(500, "INTERNAL_ERROR", "Gagal mengunci soal.");
  }

  return apiSuccess({ id: q.id, is_locked: true });
}
