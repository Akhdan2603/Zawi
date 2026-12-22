import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireTeacherApi } from "@/lib/auth/teacher-guard";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const publishSchema = z.object({
  is_published: z.boolean(),
});

export async function POST(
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

  const parsed = publishSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(400, "VALIDATION_ERROR", "Payload publish tidak valid.");
  }

  const admin = createSupabaseAdminClient();

  if (parsed.data.is_published) {
    // Check that all test questions in this module are properly paired (Form A & B share pair_key)
    const { data: testQs } = await admin
      .from("questions")
      .select("id, form, pair_key")
      .eq("module_id", id)
      .eq("purpose", "test");

    const pairMap = new Map<string, Set<string>>();
    for (const q of testQs ?? []) {
      if (!q.pair_key || !q.form) continue;
      const forms = pairMap.get(q.pair_key) ?? new Set<string>();
      forms.add(q.form);
      pairMap.set(q.pair_key, forms);
    }

    const unpaired = [...pairMap.values()].filter(
      (forms) => !(forms.has("A") && forms.has("B"))
    );

    if (unpaired.length > 0) {
      return apiError(
        409,
        "CONFLICT",
        `Masih terdapat ${unpaired.length} soal tes yang belum memiliki pasangan Form A dan Form B lengkap.`
      );
    }
  }

  const { data, error } = await admin
    .from("modules")
    .update({ is_published: parsed.data.is_published })
    .eq("id", id)
    .select("*")
    .single();

  if (error || !data) {
    return apiError(404, "NOT_FOUND", "Modul tidak ditemukan.");
  }

  return apiSuccess({ module: data });
}
