import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireTeacherApi } from "@/lib/auth/teacher-guard";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const indicatorSchema = z.object({
  code: z.string().trim().min(2).max(20).toUpperCase(),
  name: z.string().trim().min(3).max(200),
  description: z.string().trim().min(5).max(1000),
  source_reference: z.string().trim().max(300).default(""),
});

export async function GET() {
  const guard = await requireTeacherApi();
  if (!guard.ok) return guard.response;

  const admin = createSupabaseAdminClient();
  const { data } = await admin
    .from("science_indicators")
    .select("*")
    .order("code", { ascending: true });

  return apiSuccess({ indicators: data ?? [] });
}

export async function POST(req: NextRequest) {
  const guard = await requireTeacherApi();
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError(400, "BAD_REQUEST", "Body JSON tidak valid.");
  }

  const parsed = indicatorSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(400, "VALIDATION_ERROR", "Data indikator tidak valid.");
  }

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("science_indicators")
    .insert(parsed.data)
    .select("*")
    .single();

  if (error || !data) {
    return apiError(409, "CONFLICT", "Kode indikator mungkin sudah digunakan.");
  }

  return apiSuccess({ indicator: data }, 201);
}
