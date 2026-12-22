import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireTeacherApi } from "@/lib/auth/teacher-guard";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const replaceOptionsSchema = z
  .array(
    z.object({
      label: z.enum(["A", "B", "C", "D", "E"]),
      option_text: z.string().trim().min(1).max(1000),
      is_correct: z.boolean(),
      feedback: z.string().trim().max(1000).default(""),
    })
  )
  .min(2)
  .max(5);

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
    .select("id, is_locked, answer_type")
    .eq("id", id)
    .maybeSingle();

  if (!q) return apiError(404, "NOT_FOUND", "Soal tidak ditemukan.");
  if (q.is_locked) {
    return apiError(409, "CONFLICT", "Opsi soal terkunci tidak dapat diubah.");
  }
  if (q.answer_type !== "mcq") {
    return apiError(400, "BAD_REQUEST", "Opsi hanya berlaku untuk soal pilihan ganda.");
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError(400, "BAD_REQUEST", "Body JSON tidak valid.");
  }

  const parsed = replaceOptionsSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(400, "VALIDATION_ERROR", "Format opsi tidak valid.");
  }

  const correctCount = parsed.data.filter((o) => o.is_correct).length;
  if (correctCount !== 1) {
    return apiError(
      400,
      "VALIDATION_ERROR",
      "Soal pilihan ganda wajib memiliki tepat satu opsi yang benar."
    );
  }

  await admin.from("question_options").delete().eq("question_id", id);
  const { data, error } = await admin
    .from("question_options")
    .insert(
      parsed.data.map((o) => ({
        question_id: id,
        ...o,
      }))
    )
    .select("*");

  if (error) {
    return apiError(500, "INTERNAL_ERROR", "Gagal menyimpan opsi soal.");
  }

  return apiSuccess({ options: data ?? [] });
}
