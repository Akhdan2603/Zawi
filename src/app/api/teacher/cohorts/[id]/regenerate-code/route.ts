import crypto from "crypto";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireTeacherApi } from "@/lib/auth/teacher-guard";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

function generateJoinCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 8; i++) {
    out += alphabet[crypto.randomInt(0, alphabet.length)];
  }
  return out;
}

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireTeacherApi();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const admin = createSupabaseAdminClient();
  const joinCode = generateJoinCode();

  const { data, error } = await admin
    .from("cohorts")
    .update({ join_code: joinCode })
    .eq("id", id)
    .select("join_code")
    .single();

  if (error || !data) {
    return apiError(404, "NOT_FOUND", "Kelas tidak ditemukan.");
  }

  return apiSuccess({ join_code: data.join_code });
}
