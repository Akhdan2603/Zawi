import { NextRequest } from "next/server";
import { z } from "zod";
import crypto from "crypto";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireTeacherApi } from "@/lib/auth/teacher-guard";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const pairSchema = z.object({
  question_a_id: z.string().uuid(),
  question_b_id: z.string().uuid(),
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

  const parsed = pairSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(400, "VALIDATION_ERROR", "ID soal Form A dan Form B tidak valid.");
  }

  const { question_a_id, question_b_id } = parsed.data;
  if (question_a_id === question_b_id) {
    return apiError(400, "VALIDATION_ERROR", "Soal Form A dan B harus berbeda.");
  }

  const admin = createSupabaseAdminClient();
  const { data: pairRows } = await admin
    .from("questions")
    .select("id, module_id, indicator_id, purpose, form, is_locked")
    .in("id", [question_a_id, question_b_id]);

  const qA = (pairRows ?? []).find((q) => q.id === question_a_id);
  const qB = (pairRows ?? []).find((q) => q.id === question_b_id);

  if (!qA || !qB) {
    return apiError(404, "NOT_FOUND", "Salah satu soal tidak ditemukan.");
  }
  if (qA.purpose !== "test" || qB.purpose !== "test") {
    return apiError(400, "VALIDATION_ERROR", "Hanya soal tes yang dapat dipasangkan.");
  }
  if (qA.form !== "A" || qB.form !== "B") {
    return apiError(
      400,
      "VALIDATION_ERROR",
      "Pastikan soal pertama adalah Form A dan soal kedua adalah Form B."
    );
  }
  if (qA.module_id !== qB.module_id || qA.indicator_id !== qB.indicator_id) {
    return apiError(
      400,
      "VALIDATION_ERROR",
      "Soal pasangan Form A dan B wajib berasal dari modul dan indikator yang sama."
    );
  }
  if (qA.is_locked || qB.is_locked) {
    return apiError(
      409,
      "CONFLICT",
      "Soal yang sudah terkunci tidak dapat diubah pasangannya."
    );
  }

  const sharedPairKey = crypto.randomUUID();
  const { error } = await admin
    .from("questions")
    .update({ pair_key: sharedPairKey })
    .in("id", [question_a_id, question_b_id]);

  if (error) {
    return apiError(500, "INTERNAL_ERROR", "Gagal memasangkan soal Form A dan B.");
  }

  return apiSuccess({ pair_key: sharedPairKey });
}
