import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireTeacherApi } from "@/lib/auth/teacher-guard";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const missionSchema = z.object({
  module_id: z.string().uuid(),
  title: z.string().trim().min(2).max(200),
  scenario: z.string().trim().min(5).max(5000),
  xp_reward: z.number().int().min(0).max(500).default(30),
  is_required: z.boolean().default(true),
  order_no: z.number().int().min(1).max(100).default(1),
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

  const parsed = missionSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(400, "VALIDATION_ERROR", "Data misi tidak valid.");
  }

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("missions")
    .insert(parsed.data)
    .select("*")
    .single();

  if (error || !data) {
    return apiError(500, "INTERNAL_ERROR", "Gagal menambahkan misi.");
  }

  return apiSuccess({ mission: data }, 201);
}
