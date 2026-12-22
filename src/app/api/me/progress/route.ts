import { apiError, apiSuccess } from "@/lib/api/response";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getStudentModulesSummary } from "@/lib/server/student-data";
import {
  computeLevelFromXp,
  xpThresholdForLevel,
} from "@/lib/domain/gamification";

export const dynamic = "force-dynamic";

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx) {
    return apiError(401, "UNAUTHORIZED", "Silakan masuk terlebih dahulu.");
  }

  const admin = createSupabaseAdminClient();
  const [{ modules }, { data: xpRows }, { data: badgeRows }, { data: windows }] =
    await Promise.all([
      getStudentModulesSummary(ctx),
      admin
        .from("xp_transactions")
        .select("xp")
        .eq("student_id", ctx.userId),
      admin
        .from("student_badges")
        .select("earned_at, badges(code, name, description)")
        .eq("student_id", ctx.userId)
        .order("earned_at", { ascending: false }),
      ctx.cohortId
        ? admin
            .from("cohort_test_windows")
            .select("module_id, type, opens_at, closes_at, modules(title)")
            .eq("cohort_id", ctx.cohortId)
            .gte("closes_at", new Date().toISOString())
            .order("opens_at", { ascending: true })
        : Promise.resolve({ data: [] }),
    ]);

  const totalXp = (xpRows ?? []).reduce((s, r) => s + (r.xp ?? 0), 0);
  const level = computeLevelFromXp(totalXp);
  const currentLevelXp = xpThresholdForLevel(level);
  const nextLevelXp = xpThresholdForLevel(level + 1);
  const span = Math.max(1, nextLevelXp - currentLevelXp);
  const levelProgressPct = Math.min(
    100,
    Math.round(((totalXp - currentLevelXp) / span) * 100)
  );

  return apiSuccess({
    account_type: ctx.accountType,
    xp: totalXp,
    level,
    current_level_xp: currentLevelXp,
    next_level_xp: nextLevelXp,
    level_progress_pct: levelProgressPct,
    modules: modules.map((m) => ({
      id: m.id,
      title: m.title,
      order_no: m.order_no,
      status: m.status,
      pct: m.progress_pct,
      lock_reason: m.lock_reason,
      pretest_status: m.pretest_status,
      posttest_status: m.posttest_status,
    })),
    badges: (badgeRows ?? []).map((b) => ({
      earned_at: b.earned_at,
      ...(b.badges as unknown as {
        code: string;
        name: string;
        description: string;
      }),
    })),
    upcoming_windows: windows ?? [],
  });
}
