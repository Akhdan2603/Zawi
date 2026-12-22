import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireTeacherApi } from "@/lib/auth/teacher-guard";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { validateAndNormalizeEmbedUrl } from "@/lib/domain/embed-validator";

const updateMaterialSchema = z.object({
  type: z.enum(["text", "video", "simulation", "flashcard"]).optional(),
  title: z.string().trim().min(2).max(200).optional(),
  content: z.string().max(50000).optional(),
  embed_url: z.string().trim().max(500).optional().nullable(),
  is_required: z.boolean().optional(),
  is_visible: z.boolean().optional(),
  order_no: z.number().int().min(1).max(200).optional(),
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

  const parsed = updateMaterialSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(400, "VALIDATION_ERROR", "Data materi tidak valid.");
  }

  const payload = { ...parsed.data };
  if (payload.embed_url) {
    const check = validateAndNormalizeEmbedUrl(payload.embed_url);
    if (!check.valid || !check.normalizedUrl) {
      return apiError(
        400,
        "VALIDATION_ERROR",
        check.error ?? "Domain embed tidak diizinkan."
      );
    }
    payload.embed_url = check.normalizedUrl;
  }

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("materials")
    .update(payload)
    .eq("id", id)
    .select("*")
    .single();

  if (error || !data) {
    return apiError(404, "NOT_FOUND", "Materi tidak ditemukan.");
  }

  return apiSuccess({ material: data });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireTeacherApi();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const admin = createSupabaseAdminClient();
  const { error } = await admin.from("materials").delete().eq("id", id);
  if (error) {
    return apiError(409, "CONFLICT", "Materi gagal dihapus (mungkin sudah dipakai progres siswa).");
  }
  return apiSuccess({ deleted: true });
}
