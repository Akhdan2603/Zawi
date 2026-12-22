import { apiError, apiSuccess } from "@/lib/api/response";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx) {
    return apiError(401, "UNAUTHORIZED", "Silakan masuk terlebih dahulu.");
  }

  const admin = createSupabaseAdminClient();
  const [{ data: allBadges }, { data: earned }] = await Promise.all([
    admin.from("badges").select("id, code, name, description, criteria").order("code"),
    admin
      .from("student_badges")
      .select("badge_id, earned_at")
      .eq("student_id", ctx.userId),
  ]);

  const earnedMap = new Map(
    (earned ?? []).map((e) => [e.badge_id, e.earned_at])
  );

  return apiSuccess({
    badges: (allBadges ?? []).map((b) => ({
      id: b.id,
      code: b.code,
      name: b.name,
      description: b.description,
      criteria: b.criteria,
      earned: earnedMap.has(b.id),
      earned_at: earnedMap.get(b.id) ?? null,
    })),
  });
}
