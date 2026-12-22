import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireTeacherApi } from "@/lib/auth/teacher-guard";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const updateIndicatorSchema = z.object({
  code: z.string().trim().min(2).max(20).toUpperCase().optional(),
  name: z.string().trim().min(3).max(200).optional(),
  description: z.string().trim().min(5).max(1000).optional(),
  source_reference: z.string().trim().max(300).optional(),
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

  const parsed = updateIndicatorSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(400, "VALIDATION_ERROR", "Data indikator tidak valid.");
  }

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("science_indicators")
    .update(parsed.data)
    .eq("id", id)
    .select("*")
    .single();

  if (error || !data) {
    return apiError(404, "NOT_FOUND", "Indikator tidak ditemukan.");
  }

  return apiSuccess({ indicator: data });
}
