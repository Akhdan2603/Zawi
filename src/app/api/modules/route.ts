import { apiError, apiSuccess } from "@/lib/api/response";
import { getAuthContext } from "@/lib/auth/session";
import { getStudentModulesSummary } from "@/lib/server/student-data";

export const dynamic = "force-dynamic";

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx) {
    return apiError(401, "UNAUTHORIZED", "Silakan masuk terlebih dahulu.");
  }

  const { modules } = await getStudentModulesSummary(ctx);
  return apiSuccess({ modules });
}
