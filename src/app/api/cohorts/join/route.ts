import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api/response";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { joinCohortSchema } from "@/lib/validation/schemas";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { RESEARCH_CONFIG } from "@/lib/config/research";

export async function POST(req: NextRequest) {
  const ctx = await getAuthContext();
  if (!ctx) {
    return apiError(401, "UNAUTHORIZED", "Silakan masuk terlebih dahulu.");
  }

  if (ctx.role !== "student") {
    return apiError(403, "FORBIDDEN", "Hanya akun siswa yang dapat bergabung ke kelas.");
  }

  const rate = await checkRateLimit({
    key: ctx.userId,
    action: "cohort_join",
    maxRequests: RESEARCH_CONFIG.rateLimits.cohortJoin.maxRequests,
    windowSeconds: RESEARCH_CONFIG.rateLimits.cohortJoin.windowSeconds,
  });

  if (!rate.allowed) {
    return apiError(
      429,
      "RATE_LIMITED",
      `Terlalu banyak percobaan kode kelas. Coba lagi dalam ${rate.retryAfterSeconds} detik.`,
      { "Retry-After": String(rate.retryAfterSeconds) }
    );
  }

  if (ctx.cohortId) {
    return apiError(
      409,
      "CONFLICT",
      "Anda sudah tergabung di sebuah kelas. Perubahan kelas hanya dapat dilakukan oleh guru."
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError(400, "BAD_REQUEST", "Body JSON tidak valid.");
  }

  const parsed = joinCohortSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      400,
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Format kode kelas tidak valid."
    );
  }

  const admin = createSupabaseAdminClient();
  const { data: cohort } = await admin
    .from("cohorts")
    .select("id, name, group_type, is_active")
    .eq("join_code", parsed.data.join_code)
    .maybeSingle();

  if (!cohort || !cohort.is_active) {
    return apiError(
      404,
      "NOT_FOUND",
      "Kode kelas tidak ditemukan atau kelas sudah tidak aktif."
    );
  }

  const { error: updateErr } = await admin
    .from("profiles")
    .update({ cohort_id: cohort.id })
    .eq("id", ctx.userId)
    .is("cohort_id", null);

  if (updateErr) {
    return apiError(500, "INTERNAL_ERROR", "Gagal bergabung ke kelas.");
  }

  return apiSuccess({
    cohort: {
      id: cohort.id,
      name: cohort.name,
      group_type: cohort.group_type,
    },
  });
}
