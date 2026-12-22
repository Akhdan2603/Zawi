import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireTeacherApi } from "@/lib/auth/teacher-guard";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const windowItemSchema = z.object({
  module_id: z.string().uuid(),
  type: z.enum(["pretest", "posttest"]),
  opens_at: z.string().datetime({ offset: true }),
  closes_at: z.string().datetime({ offset: true }),
});

const windowsSchema = z.array(windowItemSchema).min(1).max(30);

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireTeacherApi();
  if (!guard.ok) return guard.response;

  const { id: cohortId } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError(400, "BAD_REQUEST", "Body JSON tidak valid.");
  }

  const parsed = windowsSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      400,
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Format jadwal tes tidak valid."
    );
  }

  for (const w of parsed.data) {
    if (new Date(w.closes_at).getTime() <= new Date(w.opens_at).getTime()) {
      return apiError(
        400,
        "VALIDATION_ERROR",
        "Waktu tutup jendela tes harus lebih besar dari waktu buka."
      );
    }
  }

  const admin = createSupabaseAdminClient();
  const rows = parsed.data.map((w) => ({
    cohort_id: cohortId,
    module_id: w.module_id,
    type: w.type,
    opens_at: w.opens_at,
    closes_at: w.closes_at,
  }));

  const { data, error } = await admin
    .from("cohort_test_windows")
    .upsert(rows, { onConflict: "cohort_id,module_id,type" })
    .select("*");

  if (error) {
    return apiError(500, "INTERNAL_ERROR", "Gagal menyimpan jendela tes.");
  }

  return apiSuccess({ windows: data ?? [] });
}
