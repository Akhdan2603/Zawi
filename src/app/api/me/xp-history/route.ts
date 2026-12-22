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

  const limitParam = Number(req.nextUrl.searchParams.get("limit") ?? 30);
  const limit = Math.min(100, Math.max(1, Number.isFinite(limitParam) ? limitParam : 30));
  const cursor = req.nextUrl.searchParams.get("cursor");

  const admin = createSupabaseAdminClient();
  let query = admin
    .from("xp_transactions")
    .select("id, source_type, source_id, xp, created_at")
    .eq("student_id", ctx.userId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (cursor) {
    query = query.lt("created_at", cursor);
  }

  const { data, error } = await query;
  if (error) {
    return apiError(500, "INTERNAL_ERROR", "Gagal mengambil riwayat XP.");
  }

  return apiSuccess({
    items: data ?? [],
    next_cursor:
      data && data.length === limit ? data[data.length - 1].created_at : null,
  });
}
