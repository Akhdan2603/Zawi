import { RESEARCH_CONFIG } from "@/lib/config/research";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { StudentAccountType } from "@/types/database";

/**
 * Menghitung batas dinamis per siswa per hari (Tabel 30 PDF):
 * cap = clamp(floor, cap, floor(0.9 * dailyGlobalBudget / activeStudents))
 * Akun umum mendapat batas lebih rendah (Tabel 13 & 32 PDF).
 */
export function computeDynamicPerStudentLimit(
  activeStudentsCount: number,
  accountType: StudentAccountType
): number {
  const safeActive = Math.max(1, activeStudentsCount);
  const raw = Math.floor(
    (0.9 * RESEARCH_CONFIG.chatbot.dailyGlobalTurnBudget) / safeActive
  );
  const clamped = Math.min(
    RESEARCH_CONFIG.chatbot.dailyPerStudentCap,
    Math.max(RESEARCH_CONFIG.chatbot.dailyPerStudentFloor, raw)
  );

  if (accountType === "umum") {
    return Math.max(
      RESEARCH_CONFIG.chatbot.dailyPerStudentFloor,
      Math.floor(clamped * 0.5)
    );
  }
  return clamped;
}

export async function getStudentDailyQuotaStatus(
  studentId: string,
  accountType: StudentAccountType
): Promise<{
  used: number;
  limit: number;
  remaining: number;
  globalRequestsToday: number;
  globalLimit: number;
  mode: "ai" | "hint_only";
  resetAt: string;
}> {
  const admin = createSupabaseAdminClient();
  const todayStr = new Date().toISOString().slice(0, 10);
  const startOfDayIso = `${todayStr}T00:00:00.000Z`;

  const [{ data: sessions }, { data: usageRows }, { count: activeStudentCount }] =
    await Promise.all([
      admin
        .from("chat_sessions")
        .select("id")
        .eq("student_id", studentId),
      admin
        .from("ai_usage_daily")
        .select("requests")
        .eq("day", todayStr),
      admin
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("role", "student")
        .not("cohort_id", "is", null),
    ]);

  const sessionIds = (sessions ?? []).map((s) => s.id);
  let usedToday = 0;
  if (sessionIds.length > 0) {
    const { count } = await admin
      .from("chat_messages")
      .select("id", { count: "exact", head: true })
      .in("session_id", sessionIds)
      .eq("role", "user")
      .neq("provider", "hint_only")
      .gte("created_at", startOfDayIso);
    usedToday = count ?? 0;
  }

  const globalRequestsToday = (usageRows ?? []).reduce(
    (sum, r) => sum + (r.requests ?? 0),
    0
  );

  const estimatedActive = Math.max(
    activeStudentCount ?? 0,
    RESEARCH_CONFIG.chatbot.estimatedActiveStudentsFallback
  );
  const perStudentLimit = computeDynamicPerStudentLimit(
    estimatedActive,
    accountType
  );
  const globalLimit = RESEARCH_CONFIG.chatbot.dailyGlobalTurnBudget;

  const remainingStudent = Math.max(0, perStudentLimit - usedToday);
  const remainingGlobal = Math.max(0, globalLimit - globalRequestsToday);
  const remaining = Math.min(remainingStudent, remainingGlobal);

  const tomorrow = new Date();
  tomorrow.setUTCHours(24, 0, 0, 0);

  return {
    used: usedToday,
    limit: perStudentLimit,
    remaining,
    globalRequestsToday,
    globalLimit,
    mode: remaining > 0 ? "ai" : "hint_only",
    resetAt: tomorrow.toISOString(),
  };
}
