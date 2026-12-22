import { RESEARCH_CONFIG } from "@/lib/config/research";

/**
 * Level = floor(sqrt(total_xp / 50)) + 1 (Bagian 9.2 PDF)
 * Nilai ini selalu diturunkan dari jumlah baris xp_transactions, tidak disimpan terpisah.
 */
export function computeLevelFromXp(totalXp: number): number {
  const safeXp = Math.max(0, Math.floor(totalXp));
  return Math.floor(Math.sqrt(safeXp / RESEARCH_CONFIG.gamification.levelDivisor)) + 1;
}

/**
 * Ambang XP minimum untuk mencapai level tertentu: 50 * (level - 1)^2 (Tabel 24 PDF)
 */
export function xpThresholdForLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return RESEARCH_CONFIG.gamification.levelDivisor * Math.pow(safeLevel - 1, 2);
}

/**
 * Aturan XP soal [ASUMSI - Bagian 9.3 PDF]:
 * XP soal = pembulatan ke atas (ceil) dari (base_xp * faktor_hint * faktor_percobaan)
 * dengan minimum 1 XP, hanya diberikan pada jawaban benar pertama.
 * Contoh PDF: base 10, 1 hint (0.75), percobaan 1 (1.00) = 7.5 -> 8.
 */
export function computeQuestionXp(params: {
  baseXp: number;
  hintsUsed: number;
  attemptNo: number;
  alreadyAwarded: boolean;
}): {
  base: number;
  hint_factor: number;
  attempt_factor: number;
  awarded: number;
} {
  const clampedHints = Math.min(3, Math.max(0, Math.floor(params.hintsUsed)));
  const clampedAttempt = Math.min(3, Math.max(1, Math.floor(params.attemptNo)));

  const hintFactor = RESEARCH_CONFIG.gamification.hintFactors[clampedHints] ?? 0.25;
  const attemptFactor = RESEARCH_CONFIG.gamification.attemptFactors[clampedAttempt] ?? 0.25;

  if (params.alreadyAwarded || params.baseXp <= 0) {
    return {
      base: params.baseXp,
      hint_factor: hintFactor,
      attempt_factor: attemptFactor,
      awarded: 0,
    };
  }

  const raw = params.baseXp * hintFactor * attemptFactor;
  const awarded = Math.max(
    RESEARCH_CONFIG.gamification.minQuestionXpOnFirstCorrect,
    Math.round(raw)
  );

  return {
    base: params.baseXp,
    hint_factor: hintFactor,
    attempt_factor: attemptFactor,
    awarded,
  };
}
