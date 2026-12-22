import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api/response";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { computeLevelFromXp } from "@/lib/domain/gamification";
import { updateNameSchema } from "@/lib/validation/schemas";

export const dynamic = "force-dynamic";

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx) {
    return apiError(401, "UNAUTHORIZED", "Silakan masuk terlebih dahulu.");
  }

  const admin = createSupabaseAdminClient();
  const { data: xpRows } = await admin
    .from("xp_transactions")
    .select("xp")
    .eq("student_id", ctx.userId);

  const totalXp = (xpRows ?? []).reduce((acc, row) => acc + (row.xp ?? 0), 0);
  const level = computeLevelFromXp(totalXp);

  return apiSuccess({
    id: ctx.userId,
    role: ctx.role,
    account_type: ctx.accountType,
    full_name: ctx.fullName,
    anon_code: ctx.anonCode,
    cohort: ctx.cohort,
    consent_at: ctx.consentAt,
    consent_version: ctx.consentVersion,
    xp: totalXp,
    level,
  });
}

export async function PATCH(req: NextRequest) {
  const ctx = await getAuthContext();
  if (!ctx) {
    return apiError(401, "UNAUTHORIZED", "Silakan masuk terlebih dahulu.");
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError(400, "BAD_REQUEST", "Body JSON tidak valid.");
  }

  const parsed = updateNameSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      400,
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Data tidak valid."
    );
  }

  const admin = createSupabaseAdminClient();
  const { data: updated, error } = await admin
    .from("profiles")
    .update({ full_name: parsed.data.full_name })
    .eq("id", ctx.userId)
    .select("id, role, full_name, anon_code, cohort_id, consent_at, consent_version")
    .single();

  if (error || !updated) {
    return apiError(500, "INTERNAL_ERROR", "Gagal memperbarui nama profil.");
  }

  return apiSuccess(updated);
}
