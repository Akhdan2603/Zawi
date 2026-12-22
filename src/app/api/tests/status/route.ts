import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api/response";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const ctx = await getAuthContext();
  if (!ctx) {
    return apiError(401, "UNAUTHORIZED", "Silakan masuk terlebih dahulu.");
  }

  const moduleId = req.nextUrl.searchParams.get("module_id");
  if (!moduleId) {
    return apiError(400, "VALIDATION_ERROR", "Parameter module_id wajib diisi.");
  }

  const admin = createSupabaseAdminClient();
  const [{ data: preCheck }, { data: postCheck }, { data: sessions }, { data: windows }] =
    await Promise.all([
      admin.rpc("fn_can_start_test", {
        p_student_id: ctx.userId,
        p_module_id: moduleId,
        p_type: "pretest",
      }),
      admin.rpc("fn_can_start_test", {
        p_student_id: ctx.userId,
        p_module_id: moduleId,
        p_type: "posttest",
      }),
      admin
        .from("test_sessions")
        .select("id, type, form, status, score, started_at, submitted_at")
        .eq("student_id", ctx.userId)
        .eq("module_id", moduleId),
      ctx.cohortId
        ? admin
            .from("cohort_test_windows")
            .select("type, opens_at, closes_at")
            .eq("cohort_id", ctx.cohortId)
            .eq("module_id", moduleId)
        : Promise.resolve({ data: [] }),
    ]);

  const preGate = Array.isArray(preCheck) ? preCheck[0] : preCheck;
  const postGate = Array.isArray(postCheck) ? postCheck[0] : postCheck;

  const preSession = (sessions ?? []).find((s) => s.type === "pretest") ?? null;
  const postSession = (sessions ?? []).find((s) => s.type === "posttest") ?? null;
  const preWindow = (windows ?? []).find((w) => w.type === "pretest") ?? null;
  const postWindow = (windows ?? []).find((w) => w.type === "posttest") ?? null;

  return apiSuccess({
    pretest: {
      state: preSession?.status ?? (preGate?.allowed ? "available" : "locked"),
      allowed: Boolean(preGate?.allowed),
      reason: preGate?.reason ?? null,
      window: preWindow,
      session: preSession,
    },
    posttest: {
      state: postSession?.status ?? (postGate?.allowed ? "available" : "locked"),
      allowed: Boolean(postGate?.allowed),
      reason: postGate?.reason ?? null,
      window: postWindow,
      session: postSession,
    },
  });
}
