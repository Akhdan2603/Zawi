import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireTeacherApi } from "@/lib/auth/teacher-guard";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const updateQuestionSchema = z.object({
  indicator_id: z.string().uuid().optional(),
  stem: z.string().trim().min(5).max(5000).optional(),
  stimulus: z.any().optional().nullable(),
  numeric_answer: z.number().optional().nullable(),
  numeric_tolerance: z.number().min(0).optional().nullable(),
  explanation: z.string().trim().max(5000).optional(),
  base_xp: z.number().int().min(0).max(200).optional(),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireTeacherApi();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const admin = createSupabaseAdminClient();
  const { data } = await admin
    .from("questions")
    .select("*, question_options(*), question_hints(*), science_indicators(*)")
    .eq("id", id)
    .maybeSingle();

  if (!data) return apiError(404, "NOT_FOUND", "Soal tidak ditemukan.");
  return apiSuccess({ question: data });
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireTeacherApi();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const admin = createSupabaseAdminClient();

  const { data: existing } = await admin
    .from("questions")
    .select("id, is_locked")
    .eq("id", id)
    .maybeSingle();

  if (!existing) return apiError(404, "NOT_FOUND", "Soal tidak ditemukan.");
  if (existing.is_locked) {
    return apiError(
      409,
      "CONFLICT",
      "Soal tes sudah terkunci permanen dan tidak dapat diubah. Buat soal baru sebagai gantinya."
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError(400, "BAD_REQUEST", "Body JSON tidak valid.");
  }

  const parsed = updateQuestionSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(400, "VALIDATION_ERROR", "Data pembaruan soal tidak valid.");
  }

  const { data, error } = await admin
    .from("questions")
    .update(parsed.data)
    .eq("id", id)
    .select("*")
    .single();

  if (error || !data) {
    return apiError(500, "INTERNAL_ERROR", "Gagal memperbarui soal.");
  }

  return apiSuccess({ question: data });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireTeacherApi();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const admin = createSupabaseAdminClient();

  const { data: existing } = await admin
    .from("questions")
    .select("id, is_locked")
    .eq("id", id)
    .maybeSingle();

  if (!existing) return apiError(404, "NOT_FOUND", "Soal tidak ditemukan.");
  if (existing.is_locked) {
    return apiError(
      409,
      "CONFLICT",
      "Soal tes sudah terkunci permanen dan tidak dapat dihapus."
    );
  }

  const { error } = await admin.from("questions").delete().eq("id", id);
  if (error) {
    return apiError(409, "CONFLICT", "Soal tidak dapat dihapus karena sudah dipakai dalam data jawaban.");
  }

  return apiSuccess({ deleted: true });
}
