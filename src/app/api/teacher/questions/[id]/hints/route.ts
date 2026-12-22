import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireTeacherApi } from "@/lib/auth/teacher-guard";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const replaceHintsSchema = z
  .array(
    z.object({
      level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
      hint_text: z.string().trim().min(2).max(1000),
    })
  )
  .min(1)
  .max(3);

export async function PUT(
  req: NextRequest,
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
  if (q.is_locked) {
    return apiError(409, "CONFLICT", "Hint soal terkunci tidak dapat diubah.");
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError(400, "BAD_REQUEST", "Body JSON tidak valid.");
  }

  const parsed = replaceHintsSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(400, "VALIDATION_ERROR", "Format hint tidak valid.");
  }

  await admin.from("question_hints").delete().eq("question_id", id);
  const { data, error } = await admin
    .from("question_hints")
    .insert(
      parsed.data.map((h) => ({
        question_id: id,
        level: h.level,
        hint_text: h.hint_text,
      }))
    )
    .select("*");

  if (error) {
    return apiError(500, "INTERNAL_ERROR", "Gagal menyimpan petunjuk soal.");
  }

  return apiSuccess({ hints: data ?? [] });
}
