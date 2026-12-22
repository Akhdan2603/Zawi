import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { RESEARCH_CONFIG } from "@/lib/config/research";

export interface EarnedBadgeNotice {
  code: string;
  name: string;
  description: string;
}

/**
 * Mengevaluasi dan menganugerahkan lencana berbasis penguasaan (Bagian 9.4 PDF):
 * - LS1_MASTER, LS2_MASTER, LS3_MASTER: >= 80% benar dgn <= 1 hint (min 5 soal)
 * - LEARN_FROM_MISTAKES: menjawab benar pada >= 5 soal yang sebelumnya salah
 * - MODULE_1..4_COMPLETE: seluruh materi dan misi wajib modul n selesai
 */
export async function evaluateAndAwardBadges(
  studentId: string
): Promise<EarnedBadgeNotice[]> {
  const admin = createSupabaseAdminClient();

  const [
    { data: allBadges },
    { data: ownedRows },
    { data: attemptRows },
    { data: modulesRows },
    { data: reqMatRows },
    { data: reqMisRows },
    { data: matProgRows },
    { data: misProgRows },
  ] = await Promise.all([
    admin.from("badges").select("id, code, name, description, criteria"),
    admin.from("student_badges").select("badge_id").eq("student_id", studentId),
    admin
      .from("attempts")
      .select(
        "question_id, is_correct, hints_used, created_at, questions!inner(indicator_id, purpose, science_indicators!inner(code))"
      )
      .eq("student_id", studentId)
      .is("test_session_id", null)
      .order("created_at", { ascending: true }),
    admin
      .from("modules")
      .select("id, order_no")
      .eq("is_published", true),
    admin
      .from("materials")
      .select("id, module_id")
      .eq("is_required", true)
      .eq("is_visible", true),
    admin
      .from("missions")
      .select("id, module_id")
      .eq("is_required", true),
    admin
      .from("material_progress")
      .select("material_id")
      .eq("student_id", studentId),
    admin
      .from("mission_progress")
      .select("mission_id, status")
      .eq("student_id", studentId)
      .eq("status", "completed"),
  ]);

  const ownedSet = new Set((ownedRows ?? []).map((r) => r.badge_id as string));
  const completedMatSet = new Set(
    (matProgRows ?? []).map((r) => r.material_id as string)
  );
  const completedMisSet = new Set(
    (misProgRows ?? []).map((r) => r.mission_id as string)
  );

  // Aggregate per-question performance for indicator mastery & recovery
  type QPerf = {
    indicatorCode: string;
    hadWrong: boolean;
    recoveredAfterWrong: boolean;
    solvedLowHint: boolean;
  };
  const qMap = new Map<string, QPerf>();

  for (const row of attemptRows ?? []) {
    const qObj = row.questions as unknown as {
      science_indicators?: { code?: string };
    };
    const indicatorCode = qObj?.science_indicators?.code ?? "";
    const existing = qMap.get(row.question_id) ?? {
      indicatorCode,
      hadWrong: false,
      recoveredAfterWrong: false,
      solvedLowHint: false,
    };

    if (!row.is_correct) {
      existing.hadWrong = true;
    } else {
      if (existing.hadWrong) {
        existing.recoveredAfterWrong = true;
      }
      if (
        (row.hints_used ?? 0) <= RESEARCH_CONFIG.gamification.masteryBadgeMaxHints
      ) {
        existing.solvedLowHint = true;
      }
    }
    qMap.set(row.question_id, existing);
  }

  const newlyEarned: EarnedBadgeNotice[] = [];

  for (const badge of allBadges ?? []) {
    if (ownedSet.has(badge.id)) continue;

    const criteria = (badge.criteria ?? {}) as Record<string, unknown>;
    let qualified = false;

    if (
      criteria.type === "indicator_mastery" ||
      typeof criteria.indicator === "string"
    ) {
      const targetInd = String(criteria.indicator ?? "");
      const minPct = Number(
        criteria.min_correct_pct ??
          RESEARCH_CONFIG.gamification.masteryBadgeMinCorrectPct
      );
      const minQ = Number(
        criteria.min_questions ??
          RESEARCH_CONFIG.gamification.masteryBadgeMinQuestions
      );
      const perfs = [...qMap.values()].filter(
        (p) => p.indicatorCode === targetInd
      );
      if (perfs.length >= minQ) {
        const mastered = perfs.filter((p) => p.solvedLowHint).length;
        const pct = (mastered / perfs.length) * 100;
        if (pct >= minPct) qualified = true;
      }
    } else if (criteria.type === "recovery") {
      const minRec = Number(
        criteria.min_recovered ??
          RESEARCH_CONFIG.gamification.learnFromMistakesMinCount
      );
      const recoveredCount = [...qMap.values()].filter(
        (p) => p.recoveredAfterWrong
      ).length;
      if (recoveredCount >= minRec) qualified = true;
    } else if (criteria.type === "module_complete") {
      const orderNo = Number(criteria.module_order);
      const mod = (modulesRows ?? []).find((m) => m.order_no === orderNo);
      if (mod) {
        const reqMats = (reqMatRows ?? []).filter((m) => m.module_id === mod.id);
        const reqMis = (reqMisRows ?? []).filter((m) => m.module_id === mod.id);
        const allMatsDone = reqMats.every((m) => completedMatSet.has(m.id));
        const allMisDone = reqMis.every((m) => completedMisSet.has(m.id));
        if (
          (reqMats.length > 0 || reqMis.length > 0) &&
          allMatsDone &&
          allMisDone
        ) {
          qualified = true;
        }
      }
    }

    if (qualified) {
      const { error } = await admin
        .from("student_badges")
        .upsert(
          {
            student_id: studentId,
            badge_id: badge.id,
            earned_at: new Date().toISOString(),
          },
          { onConflict: "student_id,badge_id", ignoreDuplicates: true }
        );
      if (!error) {
        newlyEarned.push({
          code: badge.code,
          name: badge.name,
          description: badge.description,
        });
      }
    }
  }

  return newlyEarned;
}
