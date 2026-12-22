import type { StudentAccountType } from "@/types/database";

export interface ModuleProgressInput {
  id: string;
  title: string;
  learning_objective: string;
  order_no: number;
  is_published: boolean;
  requiredMaterialIds: string[];
  requiredMissionIds: string[];
}

export interface ComputedModuleSummary {
  id: string;
  title: string;
  learning_objective: string;
  order_no: number;
  status: "locked" | "in_progress" | "completed";
  progress_pct: number;
  learning_unlocked: boolean;
  lock_reason: string | null;
  pretest_status: "not_started" | "in_progress" | "submitted" | "unavailable";
  posttest_status: "not_started" | "in_progress" | "submitted" | "unavailable";
  materials_done: number;
  materials_total: number;
  missions_done: number;
  missions_total: number;
}

/**
 * Menghitung status buka/kunci, progres, dan alasan terkunci setiap modul
 * secara konsisten berdasarkan jenis akun (eksperimen, kontrol, umum).
 * Mengacu pada Gambar 8, Gambar 9, dan Tabel 32 PDF.
 */
export function computeModulesStatus(params: {
  modules: ModuleProgressInput[];
  completedMaterialIds: Set<string>;
  completedMissionIds: Set<string>;
  testSessions: Array<{
    module_id: string;
    type: "pretest" | "posttest";
    status: "in_progress" | "submitted";
  }>;
  manualUnlockedModuleIds: Set<string>;
  accountType: StudentAccountType;
}): ComputedModuleSummary[] {
  const sorted = [...params.modules]
    .filter((m) => m.is_published)
    .sort((a, b) => a.order_no - b.order_no);

  const results: ComputedModuleSummary[] = [];

  for (let i = 0; i < sorted.length; i++) {
    const mod = sorted[i];
    const pretest = params.testSessions.find(
      (s) => s.module_id === mod.id && s.type === "pretest"
    );
    const posttest = params.testSessions.find(
      (s) => s.module_id === mod.id && s.type === "posttest"
    );

    const pretestStatus =
      params.accountType === "umum"
        ? "unavailable"
        : pretest?.status ?? "not_started";
    const posttestStatus =
      params.accountType === "umum"
        ? "unavailable"
        : posttest?.status ?? "not_started";

    const matsTotal = mod.requiredMaterialIds.length;
    const matsDone = mod.requiredMaterialIds.filter((id) =>
      params.completedMaterialIds.has(id)
    ).length;

    const misTotal = mod.requiredMissionIds.length;
    const misDone = mod.requiredMissionIds.filter((id) =>
      params.completedMissionIds.has(id)
    ).length;

    const unitsTotal = matsTotal + misTotal;
    const unitsDone = matsDone + misDone;
    const unitsPct =
      unitsTotal > 0 ? Math.round((unitsDone / unitsTotal) * 100) : 0;

    // Cek syarat modul sebelumnya (FR-GAM-06, Tabel 22 PDF)
    const prev = i > 0 ? results[i - 1] : null;
    const unlockedByOverride = params.manualUnlockedModuleIds.has(mod.id);
    const prevSatisfied =
      !prev || unlockedByOverride || prev.status === "completed";

    if (params.accountType === "kontrol") {
      // Kelas kontrol hanya memiliki akses tes (mode khusus tes)
      const doneCount =
        (pretestStatus === "submitted" ? 1 : 0) +
        (posttestStatus === "submitted" ? 1 : 0);
      const controlPct = Math.round((doneCount / 2) * 100);
      const controlStatus: "locked" | "in_progress" | "completed" =
        doneCount === 2
          ? "completed"
          : doneCount === 1 || pretestStatus === "in_progress" || posttestStatus === "in_progress"
          ? "in_progress"
          : "in_progress";

      results.push({
        id: mod.id,
        title: mod.title,
        learning_objective: mod.learning_objective,
        order_no: mod.order_no,
        status: controlStatus,
        progress_pct: controlPct,
        learning_unlocked: false,
        lock_reason: "Akun kelas kontrol hanya mengakses pretest dan posttest.",
        pretest_status: pretestStatus,
        posttest_status: posttestStatus,
        materials_done: 0,
        materials_total: 0,
        missions_done: 0,
        missions_total: 0,
      });
      continue;
    }

    if (params.accountType === "umum") {
      const learningUnlocked = prevSatisfied;
      const allUnitsDone = unitsTotal > 0 ? unitsDone === unitsTotal : true;
      const status: "locked" | "in_progress" | "completed" = !learningUnlocked
        ? "locked"
        : allUnitsDone
        ? "completed"
        : "in_progress";

      results.push({
        id: mod.id,
        title: mod.title,
        learning_objective: mod.learning_objective,
        order_no: mod.order_no,
        status,
        progress_pct: unitsPct,
        learning_unlocked: learningUnlocked,
        lock_reason: learningUnlocked
          ? null
          : `Selesaikan materi dan misi wajib pada ${prev?.title} terlebih dahulu.`,
        pretest_status: "unavailable",
        posttest_status: "unavailable",
        materials_done: matsDone,
        materials_total: matsTotal,
        missions_done: misDone,
        missions_total: misTotal,
      });
      continue;
    }

    // Kelas eksperimen (Gambar 9 PDF):
    // 1. Syarat modul sebelumnya (kecuali modul 1 atau dilonggarkan guru)
    // 2. Pretest modul ini harus selesai sebelum materi & misi terbuka
    // 3. Modul tuntas bila seluruh unit wajib selesai AND posttest submitted
    const learningUnlocked = prevSatisfied && pretestStatus === "submitted";
    const allUnitsDone = unitsTotal > 0 ? unitsDone === unitsTotal : true;
    const isCompleted = allUnitsDone && posttestStatus === "submitted";

    let status: "locked" | "in_progress" | "completed";
    let lockReason: string | null = null;

    if (!prevSatisfied) {
      status = "locked";
      lockReason = `Tuntaskan ${prev?.title} (materi, misi, dan posttest) terlebih dahulu.`;
    } else if (pretestStatus !== "submitted") {
      status = "in_progress";
      lockReason = "Kerjakan pretest modul ini untuk membuka materi dan misi.";
    } else if (isCompleted) {
      status = "completed";
    } else {
      status = "in_progress";
    }

    results.push({
      id: mod.id,
      title: mod.title,
      learning_objective: mod.learning_objective,
      order_no: mod.order_no,
      status,
      progress_pct: unitsPct,
      learning_unlocked: learningUnlocked,
      lock_reason: lockReason,
      pretest_status: pretestStatus,
      posttest_status: posttestStatus,
      materials_done: matsDone,
      materials_total: matsTotal,
      missions_done: misDone,
      missions_total: misTotal,
    });
  }

  return results;
}
