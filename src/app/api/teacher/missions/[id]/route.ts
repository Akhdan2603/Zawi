import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireTeacherApi } from "@/lib/auth/teacher-guard";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const updateMissionSchema = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  scenario: z.string().trim().min(5).max(5000).optional(),
  xp_reward: z.number().int().min(0).max(500).optional(),
  is_required: z.boolean().optional(),
  order_no: z.number().int().min(1).max(100).optional(),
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

  const parsed = updateMissionSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(400, "VALIDATION_ERROR", "Data pembaruan misi tidak valid.");
  }

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("missions")
    .update(parsed.data)
    .eq("id", id)
    .select("*")
    .single();

  if (error || !data) {
    return apiError(404, "NOT_FOUND", "Misi tidak ditemukan.");
  }

  return apiSuccess({ mission: data });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireTeacherApi();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const admin = createSupabaseAdminClient();
  const { error } = await admin.from("missions").delete().eq("id", id);
  if (error) {
    return apiError(409, "CONFLICT", "Misi gagal dihapus.");
  }
  return apiSuccess({ deleted: true });
}
