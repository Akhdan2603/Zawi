import type { AnswerType, QuestionStimulus } from "@/types/database";

export interface GradingOptionInput {
  id: string;
  label: string;
  option_text: string;
  is_correct: boolean;
  feedback: string;
}

export interface GradingQuestionInput {
  id: string;
  answer_type: AnswerType;
  numeric_answer: number | null;
  numeric_tolerance: number | null;
  explanation: string;
  options: GradingOptionInput[];
}

export interface StudentSubmissionInput {
  selected_option_id?: string | null;
  answer_text?: string | null;
}

export interface GradingResult {
  isCorrect: boolean;
  feedback: string;
  parsedNumericValue: number | null;
}

export function parseNumericInput(raw: string): number | null {
  const normalized = raw.trim().replace(",", ".");
  if (!normalized) return null;
  const val = Number(normalized);
  return Number.isFinite(val) ? val : null;
}

export function gradeQuestion(
  question: GradingQuestionInput,
  submission: StudentSubmissionInput
): GradingResult {
  if (question.answer_type === "mcq") {
    const selected = question.options.find(
      (o) => o.id === submission.selected_option_id
    );
    if (!selected) {
      return {
        isCorrect: false,
        feedback: "Opsi jawaban tidak ditemukan.",
        parsedNumericValue: null,
      };
    }

    return {
      isCorrect: selected.is_correct,
      feedback:
        selected.feedback ||
        (selected.is_correct
          ? "Jawaban Anda tepat!"
          : "Jawaban belum tepat. Periksa kembali konsepnya."),
      parsedNumericValue: null,
    };
  }

  // Numeric question
  const parsed = parseNumericInput(submission.answer_text ?? "");
  if (parsed === null || question.numeric_answer === null) {
    return {
      isCorrect: false,
      feedback: "Masukkan jawaban berupa angka yang valid.",
      parsedNumericValue: null,
    };
  }

  const target = Number(question.numeric_answer);
  const tolerance = Math.abs(Number(question.numeric_tolerance ?? 0));
  const isCorrect = Math.abs(parsed - target) <= tolerance;

  return {
    isCorrect,
    feedback: isCorrect
      ? "Perhitungan numerik Anda tepat!"
      : "Nilai numerik belum sesuai. Periksa kembali satuan, tanda, dan rumus yang digunakan.",
    parsedNumericValue: parsed,
  };
}

/**
 * Menghapus seluruh kolom sensitif sebelum soal dikirim ke browser siswa.
 */
export function sanitizeQuestionForStudent<
  T extends {
    id: string;
    stem: string;
    stimulus: QuestionStimulus | null;
    answer_type: AnswerType;
    options?: Array<{ id: string; label: string; option_text: string }>;
  },
>(q: T) {
  return {
    id: q.id,
    stem: q.stem,
    stimulus: q.stimulus,
    answer_type: q.answer_type,
    options: (q.options ?? [])
      .slice()
      .sort((a, b) => a.label.localeCompare(b.label))
      .map((o) => ({
        id: o.id,
        label: o.label,
        text: o.option_text,
      })),
  };
}
