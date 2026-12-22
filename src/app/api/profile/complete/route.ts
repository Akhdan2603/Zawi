import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api/response";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { completeProfileSchema } from "@/lib/validation/schemas";

export async function POST(req: NextRequest) {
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

  const parsed = completeProfileSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      400,
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Data onboarding tidak valid."
    );
  }

  const admin = createSupabaseAdminClient();
  const nowIso = new Date().toISOString();

  const { error } = await admin
    .from("profiles")
    .update({
      full_name: parsed.data.full_name,
      consent_at: ctx.consentAt ?? nowIso,
      consent_version: parsed.data.consent_version,
    })
    .eq("id", ctx.userId);

  if (error) {
    return apiError(500, "INTERNAL_ERROR", "Gagal menyimpan data persetujuan.");
  }

  return apiSuccess({ ok: true, consent_at: ctx.consentAt ?? nowIso });
}
