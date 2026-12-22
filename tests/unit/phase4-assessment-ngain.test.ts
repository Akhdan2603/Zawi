import { describe, expect, it } from "vitest";
import { computeDescriptiveStats, computeNGain } from "@/lib/domain/ngain";
import {
  gradeQuestion,
  parseNumericInput,
  sanitizeQuestionForStudent,
} from "@/lib/domain/scoring";

describe("Phase 4 N-Gain & Server-Side Assessment Scoring", () => {
  it("computes N-Gain = 0.50 for pretest 40 and posttest 70 (PDF Section 8.6)", () => {
    const res = computeNGain(40, 70);
    expect(res.nGain).toBe(0.5);
    expect(res.category).toBe("sedang");
    expect(res.excludedReason).toBeNull();
  });

  it("handles pretest = 100 as special excluded case without division by zero (PDF Section 8.6)", () => {
    const res = computeNGain(100, 100);
    expect(res.nGain).toBeNull();
    expect(res.category).toBe("excluded_ceiling");
    expect(res.excludedReason).toBe("pretest_100");
  });

  it("assigns Hake categories correctly", () => {
    expect(computeNGain(20, 80).category).toBe("tinggi"); // 60/80 = 0.75
    expect(computeNGain(50, 60).category).toBe("rendah"); // 10/50 = 0.20
  });

  it("computes descriptive stats accurately", () => {
    const stats = computeDescriptiveStats([40, 60, 80]);
    expect(stats.n).toBe(3);
    expect(stats.mean).toBe(60);
    expect(stats.sd).toBe(20);
  });

  it("grades MCQ with distractor misconception feedback", () => {
    const q = {
      id: "q1",
      answer_type: "mcq" as const,
      numeric_answer: null,
      numeric_tolerance: null,
      explanation: "Komponen sejajar gerak adalah F cos theta.",
      options: [
        {
          id: "o1",
          label: "A",
          option_text: "F cos theta",
          is_correct: true,
          feedback: "Tepat!",
        },
        {
          id: "o2",
          label: "B",
          option_text: "F sin theta",
          is_correct: false,
          feedback: "Tertukar antara sin dan cos.",
        },
      ],
    };

    const wrong = gradeQuestion(q, { selected_option_id: "o2" });
    expect(wrong.isCorrect).toBe(false);
    expect(wrong.feedback).toContain("Tertukar");

    const right = gradeQuestion(q, { selected_option_id: "o1" });
    expect(right.isCorrect).toBe(true);
  });

  it("grades numeric questions with comma/dot normalization and tolerance", () => {
    expect(parseNumericInput("1,44")).toBe(1.44);
    const q = {
      id: "q2",
      answer_type: "numeric" as const,
      numeric_answer: 386,
      numeric_tolerance: 5,
      explanation: "W = 40 * 10 * cos(15)",
      options: [],
    };
    expect(gradeQuestion(q, { answer_text: "385" }).isCorrect).toBe(true);
    expect(gradeQuestion(q, { answer_text: "392" }).isCorrect).toBe(false);
  });

  it("never leaks answer keys or explanations when sanitizing questions for students", () => {
    const raw = {
      id: "q3",
      stem: "Soal",
      stimulus: null,
      answer_type: "mcq" as const,
      numeric_answer: 42,
      numeric_tolerance: 1,
      explanation: "Rahasia pembahasan",
      options: [
        {
          id: "o1",
          label: "A",
          option_text: "Opsi A",
          is_correct: true,
          feedback: "Benar sekali",
        },
      ],
    };

    const safe = sanitizeQuestionForStudent(raw) as Record<string, unknown>;
    expect(safe.numeric_answer).toBeUndefined();
    expect(safe.explanation).toBeUndefined();
    const opts = safe.options as Array<Record<string, unknown>>;
    expect(opts[0].is_correct).toBeUndefined();
    expect(opts[0].feedback).toBeUndefined();
    expect(opts[0].text).toBe("Opsi A");
  });
});
