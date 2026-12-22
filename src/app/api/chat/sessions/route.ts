import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api/response";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getStudentModulesSummary } from "@/lib/server/student-data";

const createSessionSchema = z.object({
  module_id: z.string().uuid(),
  question_id: z.string().uuid().optional().nullable(),
});

export async function POST(req: NextRequest) {
  const ctx = await getAuthContext();
  if (!ctx) {
    return apiError(401, "UNAUTHORIZED", "Silakan masuk terlebih dahulu.");
  }
  if (ctx.accountType === "kontrol") {
    return apiError(403, "FORBIDDEN", "Akun kelas kontrol tidak memiliki akses chatbot.");
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError(400, "BAD_REQUEST", "Body JSON tidak valid.");
  }

  const parsed = createSessionSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(400, "VALIDATION_ERROR", "Data sesi chat tidak valid.");
  }

  const admin = createSupabaseAdminClient();
  const { data: activeTest } = await admin
    .from("test_sessions")
    .select("id")
    .eq("student_id", ctx.userId)
    .eq("status", "in_progress")
    .limit(1)
    .maybeSingle();

  if (activeTest) {
    return apiError(
      403,
      "FORBIDDEN",
      "Chatbot dinonaktifkan selama sesi tes penelitian berlangsung."
    );
  }

  const { modules } = await getStudentModulesSummary(ctx);
  const mod = modules.find((m) => m.id === parsed.data.module_id);
  if (!mod || !mod.learning_unlocked) {
    return apiError(
      403,
      "FORBIDDEN",
      mod?.lock_reason ?? "Modul belum terbuka untuk diskusi chatbot."
    );
  }

  // Ensure question_id (if provided) is NOT a test question
  let verifiedQuestionId: string | null = null;
  if (parsed.data.question_id) {
    const { data: q } = await admin
      .from("questions")
      .select("id, purpose")
      .eq("id", parsed.data.question_id)
      .maybeSingle();
    if (q && q.purpose !== "test") {
      verifiedQuestionId = q.id;
    }
  }

  const { data: session, error } = await admin
    .from("chat_sessions")
    .insert({
      student_id: ctx.userId,
      module_id: parsed.data.module_id,
      question_id: verifiedQuestionId,
    })
    .select("id, module_id, question_id, started_at")
    .single();

  if (error || !session) {
    return apiError(500, "INTERNAL_ERROR", "Gagal membuat sesi chatbot.");
  }

  return apiSuccess({ session_id: session.id, session }, 201);
}
