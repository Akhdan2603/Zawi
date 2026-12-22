import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireTeacherApi } from "@/lib/auth/teacher-guard";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { validateAndNormalizeEmbedUrl } from "@/lib/domain/embed-validator";

const materialSchema = z.object({
  module_id: z.string().uuid(),
  type: z.enum(["text", "video", "simulation", "flashcard"]),
  title: z.string().trim().min(2).max(200),
  content: z.string().max(50000).default(""),
  embed_url: z.string().trim().max(500).optional().nullable(),
  is_required: z.boolean().default(true),
  is_visible: z.boolean().default(true),
  order_no: z.number().int().min(1).max(200).default(1),
});

export async function POST(req: NextRequest) {
  const guard = await requireTeacherApi();
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError(400, "BAD_REQUEST", "Body JSON tidak valid.");
  }

  const parsed = materialSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      400,
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Data materi tidak valid."
    );
  }

  let normalizedEmbed: string | null = null;
  if (parsed.data.type === "video" || parsed.data.type === "simulation") {
    if (!parsed.data.embed_url) {
      return apiError(
        400,
        "VALIDATION_ERROR",
        "URL embed wajib diisi untuk materi video atau simulasi."
      );
    }
    const check = validateAndNormalizeEmbedUrl(parsed.data.embed_url);
    if (!check.valid || !check.normalizedUrl) {
      return apiError(
        400,
        "VALIDATION_ERROR",
        check.error ?? "Domain embed tidak diizinkan."
      );
    }
    normalizedEmbed = check.normalizedUrl;
  }

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("materials")
    .insert({
      ...parsed.data,
      embed_url: normalizedEmbed,
    })
    .select("*")
    .single();

  if (error || !data) {
    return apiError(500, "INTERNAL_ERROR", "Gagal menambahkan materi.");
  }

  return apiSuccess({ material: data }, 201);
}
