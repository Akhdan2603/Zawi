import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireTeacherApi } from "@/lib/auth/teacher-guard";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const moduleSchema = z.object({
  title: z.string().trim().min(3).max(160),
  learning_objective: z.string().trim().min(5).max(1000),
  order_no: z.number().int().min(1).max(50),
});

export async function GET() {
  const guard = await requireTeacherApi();
  if (!guard.ok) return guard.response;

  const admin = createSupabaseAdminClient();
  const [{ data: modules }, { data: materials }, { data: missions }] =
    await Promise.all([
      admin.from("modules").select("*").order("order_no", { ascending: true }),
      admin
        .from("materials")
        .select("*")
        .order("order_no", { ascending: true }),
      admin
        .from("missions")
        .select("*")
        .order("order_no", { ascending: true }),
    ]);

  return apiSuccess({
    modules: (modules ?? []).map((m) => ({
      ...m,
      materials: (materials ?? []).filter((mat) => mat.module_id === m.id),
      missions: (missions ?? []).filter((mis) => mis.module_id === m.id),
    })),
  });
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

  const parsed = moduleSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      400,
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Data modul tidak valid."
    );
  }

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("modules")
    .insert({
      created_by: guard.ctx.userId,
      title: parsed.data.title,
      learning_objective: parsed.data.learning_objective,
      order_no: parsed.data.order_no,
      is_published: false,
    })
    .select("*")
    .single();

  if (error || !data) {
    return apiError(500, "INTERNAL_ERROR", "Gagal membuat modul baru.");
  }

  return apiSuccess({ module: data }, 201);
}
