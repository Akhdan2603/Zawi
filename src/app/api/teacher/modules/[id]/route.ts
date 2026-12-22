import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireTeacherApi } from "@/lib/auth/teacher-guard";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const updateModuleSchema = z.object({
  title: z.string().trim().min(3).max(160).optional(),
  learning_objective: z.string().trim().min(5).max(1000).optional(),
  order_no: z.number().int().min(1).max(50).optional(),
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

  const parsed = updateModuleSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(400, "VALIDATION_ERROR", "Data pembaruan modul tidak valid.");
  }

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("modules")
    .update(parsed.data)
    .eq("id", id)
    .select("*")
    .single();

  if (error || !data) {
    return apiError(404, "NOT_FOUND", "Modul tidak ditemukan.");
  }

  return apiSuccess({ module: data });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireTeacherApi();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const admin = createSupabaseAdminClient();

  // Reject deletion if student test sessions or progress already exist (Section 19.2 PDF)
  const [{ count: testCount }, { count: chatCount }] = await Promise.all([
    admin
      .from("test_sessions")
      .select("id", { count: "exact", head: true })
      .eq("module_id", id),
    admin
      .from("chat_sessions")
      .select("id", { count: "exact", head: true })
      .eq("module_id", id),
  ]);

  if ((testCount ?? 0) > 0 || (chatCount ?? 0) > 0) {
    return apiError(
      409,
      "CONFLICT",
      "Modul tidak dapat dihapus karena sudah memiliki data tes atau aktivitas siswa."
    );
  }

  const { error } = await admin.from("modules").delete().eq("id", id);
  if (error) {
    return apiError(500, "INTERNAL_ERROR", "Gagal menghapus modul.");
  }

  return apiSuccess({ deleted: true });
}
