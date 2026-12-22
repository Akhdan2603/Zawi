import { getAuthContext, type AuthContext } from "@/lib/auth/session";
import { apiError } from "@/lib/api/response";

export async function requireTeacherApi(): Promise<
  { ok: true; ctx: AuthContext } | { ok: false; response: Response }
> {
  const ctx = await getAuthContext();
  if (!ctx) {
    return {
      ok: false,
      response: apiError(401, "UNAUTHORIZED", "Silakan masuk terlebih dahulu."),
    };
  }
  if (ctx.role !== "teacher") {
    return {
      ok: false,
      response: apiError(
        403,
        "FORBIDDEN",
        "Halaman dan API ini hanya dapat diakses oleh akun Guru."
      ),
    };
  }
  return { ok: true, ctx };
}
