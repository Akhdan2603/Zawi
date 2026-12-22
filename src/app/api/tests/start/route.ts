import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api/response";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { sanitizeQuestionForStudent } from "@/lib/domain/scoring";

const startTestSchema = z.object({
  module_id: z.string().uuid("ID modul tidak valid."),
  type: z.enum(["pretest", "posttest"]),
});

export async function POST(req: NextRequest) {
  const ctx = await getAuthContext();
  if (!ctx) {
    return apiError(401, "UNAUTHORIZED", "Silakan masuk terlebih dahulu.");
  }
  if (ctx.role !== "student" || !ctx.cohortId) {
    return apiError(
      403,
      "FORBIDDEN",
      "Hanya siswa yang tergabung di kelas penelitian yang dapat mengikuti tes."
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError(400, "BAD_REQUEST", "Body JSON tidak valid.");
  }

  const parsed = startTestSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      400,
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Permintaan tidak valid."
    );
  }

  const { module_id: moduleId, type } = parsed.data;
  const admin = createSupabaseAdminClient();

  const { data: existingSession } = await admin
    .from("test_sessions")
    .select("id, form, status")
    .eq("student_id", ctx.userId)
    .eq("module_id", moduleId)
    .eq("type", type)
    .maybeSingle();

  if (existingSession?.status === "submitted") {
    return apiError(
      409,
      "CONFLICT",
      "Anda sudah menyelesaikan tes ini. Tes tidak dapat diulang."
    );
  }

  const { data: gateRows } = await admin.rpc("fn_can_start_test", {
    p_student_id: ctx.userId,
    p_module_id: moduleId,
    p_type: type,
  });

  const gate = Array.isArray(gateRows) ? gateRows[0] : gateRows;
  if (!gate?.allowed) {
    return apiError(
      403,
      "FORBIDDEN",
      gate?.reason ?? "Tidak memenuhi syarat untuk memulai tes."
    );
  }

  let sessionId = existingSession?.id;
  let assignedForm = existingSession?.form as "A" | "B" | undefined;

  if (!sessionId) {
    const { data: formAssigned } = await admin.rpc("fn_assign_form", {
      p_student_id: ctx.userId,
      p_module_id: moduleId,
    });
    assignedForm = (formAssigned === "B" ? "B" : "A") as "A" | "B";

    // Ensure questions exist for this module & form before opening session
    const { count: qCount } = await admin
      .from("questions")
      .select("id", { count: "exact", head: true })
      .eq("module_id", moduleId)
      .eq("purpose", "test")
      .eq("form", assignedForm);

    if (!qCount || qCount === 0) {
      return apiError(
        400,
        "BAD_REQUEST",
        `Belum ada soal tes untuk Form ${assignedForm} pada modul ini.`
      );
    }

    const { data: created, error: insertErr } = await admin
      .from("test_sessions")
      .insert({
        student_id: ctx.userId,
        module_id: moduleId,
        type,
        form: assignedForm,
        status: "in_progress",
      })
      .select("id, form")
      .single();

    if (insertErr || !created) {
      return apiError(409, "CONFLICT", "Gagal membuat sesi tes.");
    }

    sessionId = created.id;
    assignedForm = created.form as "A" | "B";
  }

  // Lock all test questions for this module & form (FR-TCH-06)
  await admin
    .from("questions")
    .update({ is_locked: true })
    .eq("module_id", moduleId)
    .eq("purpose", "test")
    .eq("form", assignedForm)
    .eq("is_locked", false);

  const { data: questions } = await admin
    .from("questions")
    .select(
      "id, stem, stimulus, answer_type, question_options(id, label, option_text)"
    )
    .eq("module_id", moduleId)
    .eq("purpose", "test")
    .eq("form", assignedForm)
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });

  return apiSuccess({
    session_id: sessionId,
    form: assignedForm,
    questions: (questions ?? []).map((q) =>
      sanitizeQuestionForStudent({
        id: q.id,
        stem: q.stem,
        stimulus: q.stimulus,
        answer_type: q.answer_type,
        options: q.question_options ?? [],
      })
    ),
  });
}
