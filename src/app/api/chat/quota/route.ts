import { apiError, apiSuccess } from "@/lib/api/response";
import { getAuthContext } from "@/lib/auth/session";
import { getStudentDailyQuotaStatus } from "@/lib/ai/quota";

export const dynamic = "force-dynamic";

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx) {
    return apiError(401, "UNAUTHORIZED", "Silakan masuk terlebih dahulu.");
  }
  if (ctx.accountType === "kontrol") {
    return apiError(403, "FORBIDDEN", "Akun kelas kontrol tidak memiliki akses chatbot.");
  }

  const accountType =
    ctx.accountType === "teacher" ? "umum" : ctx.accountType;
  const quota = await getStudentDailyQuotaStatus(ctx.userId, accountType);

  return apiSuccess({
    used: quota.used,
    limit: quota.limit,
    remaining: quota.remaining,
    reset_at: quota.resetAt,
    mode: quota.mode,
  });
}
