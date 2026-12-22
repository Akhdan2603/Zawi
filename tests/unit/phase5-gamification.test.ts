import { describe, expect, it } from "vitest";
import {
  computeLevelFromXp,
  computeQuestionXp,
  xpThresholdForLevel,
} from "@/lib/domain/gamification";

describe("Phase 5 Mastery Gamification (PDF Section 9.2 & 9.3)", () => {
  it("computes XP = 8 for base_xp 10, 1 hint, attempt 1 (PDF Table 23)", () => {
    const res = computeQuestionXp({
      baseXp: 10,
      hintsUsed: 1,
      attemptNo: 1,
      alreadyAwarded: false,
    });
    expect(res.hint_factor).toBe(0.75);
    expect(res.attempt_factor).toBe(1.0);
    expect(res.awarded).toBe(8);
  });

  it("computes all PDF Table 23 XP edge cases accurately", () => {
    expect(
      computeQuestionXp({
        baseXp: 10,
        hintsUsed: 0,
        attemptNo: 1,
        alreadyAwarded: false,
      }).awarded
    ).toBe(10);

    expect(
      computeQuestionXp({
        baseXp: 10,
        hintsUsed: 0,
        attemptNo: 2,
        alreadyAwarded: false,
      }).awarded
    ).toBe(5);

    // Table 23 PDF: 10 * 0.50 * 0.25 = 1.25 -> 1 (standard rounding, min 1)
    expect(
      computeQuestionXp({
        baseXp: 10,
        hintsUsed: 2,
        attemptNo: 3,
        alreadyAwarded: false,
      }).awarded
    ).toBe(1);

    expect(
      computeQuestionXp({
        baseXp: 10,
        hintsUsed: 0,
        attemptNo: 1,
        alreadyAwarded: true,
      }).awarded
    ).toBe(0);
  });

  it("computes derived levels matching PDF Table 24 thresholds", () => {
    expect(xpThresholdForLevel(1)).toBe(0);
    expect(xpThresholdForLevel(2)).toBe(50);
    expect(xpThresholdForLevel(3)).toBe(200);
    expect(xpThresholdForLevel(4)).toBe(450);
    expect(xpThresholdForLevel(5)).toBe(800);
    expect(xpThresholdForLevel(6)).toBe(1250);

    expect(computeLevelFromXp(0)).toBe(1);
    expect(computeLevelFromXp(49)).toBe(1);
    expect(computeLevelFromXp(50)).toBe(2);
    expect(computeLevelFromXp(312)).toBe(3); // Wireframe 14.1 Rani XP 312 -> Level 3!
    expect(computeLevelFromXp(800)).toBe(5);
    expect(computeLevelFromXp(1250)).toBe(6);
  });
});
