"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MathText } from "@/components/physics/MathText";
import type { AnswerType, QuestionStimulus } from "@/types/database";
import {
  AlertCircle,
  Award,
  Bot,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  Loader2,
  Sparkles,
  XCircle,
} from "lucide-react";

export interface RunnerQuestionItem {
  id: string;
  stem: string;
  stimulus: QuestionStimulus | null;
  answer_type: AnswerType;
  base_xp: number;
  indicator: { code: string; name: string } | null;
  options: Array<{ id: string; label: string; text: string }>;
  hints_total: number;
  hints_opened: number;
  attempts_count: number;
  solved: boolean;
}

interface QuestionRunnerClientProps {
  mode: "mission" | "practice";
  moduleId: string;
  title: string;
  scenario?: string;
  questions: RunnerQuestionItem[];
  onOpenChat?: (questionId: string) => void;
}

interface AttemptResponseState {
  is_correct: boolean;
  feedback: string;
  explanation: string | null;
  xp: {
    base: number;
    hint_factor: number;
    attempt_factor: number;
    awarded: number;
  };
  level: number;
  new_badges: Array<{ code: string; name: string }>;
  mission: { status: string; score_pct: number } | null;
}

export function QuestionRunnerClient({
  mode,
  moduleId,
  title,
  scenario,
  questions,
  onOpenChat,
}: QuestionRunnerClientProps) {
  const router = useRouter();
  const [idx, setIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<Record<string, string>>({});
  const [numericAnswer, setNumericAnswer] = useState<Record<string, string>>({});
  const [openedHints, setOpenedHints] = useState<
    Record<string, Array<{ level: number; hint_text: string }>>
  >({});
  const [hintsRemaining, setHintsRemaining] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    for (const q of questions) {
      map[q.id] = Math.max(0, q.hints_total - q.hints_opened);
    }
    return map;
  });
  const [solvedMap, setSolvedMap] = useState<Record<string, boolean>>(() => {
    const map: Record<string, boolean> = {};
    for (const q of questions) map[q.id] = q.solved;
    return map;
  });
  const [feedbackMap, setFeedbackMap] = useState<
    Record<string, AttemptResponseState>
  >({});
  const [checking, setChecking] = useState(false);
  const [hintLoading, setHintLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (questions.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-white p-8 text-center">
        <p className="text-sm text-[var(--text-muted)]">
          Belum ada soal pada aktivitas ini.
        </p>
        <Link
          href={`/app/modul/${moduleId}`}
          className="mt-4 inline-block text-sm font-semibold text-[var(--brand-primary)] hover:underline"
        >
          ← Kembali ke Detail Modul
        </Link>
      </div>
    );
  }

  const q = questions[idx];
  const currentFeedback = feedbackMap[q.id];
  const currentHints = openedHints[q.id] ?? [];
  const remainingHints = hintsRemaining[q.id] ?? 0;
  const solvedCount = questions.filter((item) => solvedMap[item.id]).length;

  async function handleCheck() {
    setErrorMsg(null);
    const payload =
      q.answer_type === "mcq"
        ? { selected_option_id: selectedOption[q.id] ?? null }
        : { answer_text: numericAnswer[q.id] ?? "" };

    if (q.answer_type === "mcq" && !payload.selected_option_id) {
      setErrorMsg("Pilih salah satu jawaban terlebih dahulu.");
      return;
    }
    if (q.answer_type === "numeric" && !payload.answer_text?.trim()) {
      setErrorMsg("Masukkan jawaban numerik terlebih dahulu.");
      return;
    }

    setChecking(true);
    try {
      const res = await fetch(`/api/questions/${q.id}/attempt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error?.message ?? "Gagal memeriksa jawaban.");
        setChecking(false);
        return;
      }

      setFeedbackMap((prev) => ({ ...prev, [q.id]: data }));
      if (data.is_correct) {
        setSolvedMap((prev) => ({ ...prev, [q.id]: true }));
        router.refresh();
      }
    } catch {
      setErrorMsg("Kesalahan jaringan saat memeriksa jawaban.");
    } finally {
      setChecking(false);
    }
  }

  async function handleHint() {
    setErrorMsg(null);
    setHintLoading(true);
    try {
      const res = await fetch(`/api/questions/${q.id}/hint`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error?.message ?? "Gagal mengambil petunjuk.");
        setHintLoading(false);
        return;
      }

      setOpenedHints((prev) => ({
        ...prev,
        [q.id]: data.opened_hints ?? [
          ...(prev[q.id] ?? []),
          { level: data.level, hint_text: data.hint_text },
        ],
      }));
      setHintsRemaining((prev) => ({
        ...prev,
        [q.id]: data.remaining ?? 0,
      }));
    } catch {
      setErrorMsg("Kesalahan jaringan saat mengambil petunjuk.");
    } finally {
      setHintLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5 pb-20 sm:pb-6">
      {/* Header */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href={`/app/modul/${moduleId}`}
            className="text-sm font-semibold text-[var(--brand-primary)] hover:underline"
          >
            ← Kembali ke Modul
          </Link>
          <span className="font-mono text-xs font-bold text-[var(--text-muted)]">
            Soal {idx + 1} dari {questions.length} • Selesai {solvedCount}/
            {questions.length}
          </span>
        </div>

        <h1 className="mt-2.5 text-xl font-bold text-[var(--brand-navy)]">
          {title}
        </h1>
        {scenario && (
          <div className="mt-3 rounded-xl border border-slate-200 bg-[var(--bg-canvas)] p-4 text-sm text-[var(--text-secondary)]">
            <p className="mb-1 text-xs font-bold uppercase tracking-wider text-[var(--brand-primary)]">
              Skenario Kontekstual
            </p>
            <p className="leading-relaxed">{scenario}</p>
          </div>
        )}
      </div>

      {/* Question Card */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          {q.indicator ? (
            <span className="rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-xs font-semibold text-[var(--brand-primary)]">
              {q.indicator.code}: {q.indicator.name}
            </span>
          ) : (
            <span />
          )}
          <span className="font-mono text-xs font-semibold text-amber-700">
            XP Dasar: +{q.base_xp} XP
          </span>
        </div>

        {/* Stimulus table/data if any */}
        {q.stimulus && q.stimulus.type === "table" && q.stimulus.headers && (
          <div className="mb-5 overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
            {q.stimulus.title && (
              <div className="border-b border-[var(--border-subtle)] bg-slate-50 px-4 py-2 text-xs font-bold text-[var(--brand-navy)]">
                {q.stimulus.title}
              </div>
            )}
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-[var(--brand-navy)]">
                <tr>
                  {q.stimulus.headers.map((h, i) => (
                    <th key={i} className="border-b border-slate-200 px-3 py-2">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(q.stimulus.rows ?? []).map((row, rIdx) => (
                  <tr key={rIdx} className="border-b border-slate-100 last:border-0">
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="px-3 py-2 text-[var(--text-secondary)]">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <MathText
          content={q.stem}
          className="text-base font-medium text-[var(--brand-navy)]"
        />

        {/* Answer Input */}
        <div className="mt-5">
          {q.answer_type === "mcq" ? (
            <div className="space-y-2.5" role="radiogroup" aria-label="Pilihan jawaban">
              {q.options.map((opt) => {
                const chosen = selectedOption[q.id] === opt.id;
                return (
                  <label
                    key={opt.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-sm transition ${
                      chosen
                        ? "border-[var(--brand-primary)] bg-blue-50/70"
                        : "border-[var(--border-subtle)] bg-white hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`q-${q.id}`}
                      value={opt.id}
                      checked={chosen}
                      onChange={() =>
                        setSelectedOption((prev) => ({
                          ...prev,
                          [q.id]: opt.id,
                        }))
                      }
                      className="mt-1 h-4 w-4 text-[var(--brand-primary)]"
                    />
                    <span className="font-bold text-[var(--brand-navy)]">
                      {opt.label}.
                    </span>
                    <span className="flex-1 text-[var(--text-primary)]">
                      {opt.text}
                    </span>
                  </label>
                );
              })}
            </div>
          ) : (
            <div>
              <label
                htmlFor={`num-${q.id}`}
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
              >
                Jawaban Numerik (Angka saja)
              </label>
              <input
                id={`num-${q.id}`}
                type="text"
                inputMode="decimal"
                value={numericAnswer[q.id] ?? ""}
                onChange={(e) =>
                  setNumericAnswer((prev) => ({
                    ...prev,
                    [q.id]: e.target.value,
                  }))
                }
                placeholder="Contoh: 150 atau 1,44"
                className="w-full max-w-xs rounded-xl border border-[var(--border-subtle)] bg-white px-4 py-2.5 font-mono text-sm text-[var(--text-primary)]"
              />
            </div>
          )}
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-6 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={checking}
            onClick={handleCheck}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--brand-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-primary-hover)] disabled:opacity-60"
          >
            {checking && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>Periksa</span>
          </button>

          <button
            type="button"
            disabled={hintLoading || remainingHints === 0}
            onClick={handleHint}
            className="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
          >
            {hintLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Lightbulb className="h-4 w-4" aria-hidden="true" />
            )}
            <span>Petunjuk ({remainingHints} tersisa)</span>
          </button>

          {onOpenChat ? (
            <button
              type="button"
              onClick={() => onOpenChat(q.id)}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-white px-4 py-2.5 text-sm font-semibold text-[var(--brand-navy)] hover:bg-[var(--bg-subtle)]"
            >
              <Bot className="h-4 w-4 text-[var(--brand-primary)]" aria-hidden="true" />
              <span>Tanya Chatbot</span>
            </button>
          ) : (
            <Link
              href={`/app/chat?moduleId=${moduleId}&questionId=${q.id}`}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-white px-4 py-2.5 text-sm font-semibold text-[var(--brand-navy)] hover:bg-[var(--bg-subtle)]"
            >
              <Bot className="h-4 w-4 text-[var(--brand-primary)]" aria-hidden="true" />
              <span>Tanya Chatbot</span>
            </Link>
          )}
        </div>

        {/* Opened Hints */}
        {currentHints.length > 0 && (
          <div className="mt-5 space-y-2 rounded-xl border border-amber-200 bg-amber-50/70 p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-amber-900">
              Petunjuk Bertahap (Membuka petunjuk mengurangi XP soal)
            </p>
            {currentHints.map((h) => (
              <div key={h.level} className="text-sm text-amber-950">
                <strong className="font-mono">L{h.level}:</strong> {h.hint_text}
              </div>
            ))}
          </div>
        )}

        {/* Attempt Feedback & XP Breakdown */}
        {currentFeedback && (
          <div
            role="status"
            className={`mt-5 space-y-3 rounded-xl border p-4 ${
              currentFeedback.is_correct
                ? "border-emerald-200 bg-emerald-50/80 text-emerald-950"
                : "border-rose-200 bg-rose-50/80 text-rose-950"
            }`}
          >
            <div className="flex items-start gap-2.5">
              {currentFeedback.is_correct ? (
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
                  aria-hidden="true"
                />
              ) : (
                <XCircle
                  className="mt-0.5 h-5 w-5 shrink-0 text-rose-700"
                  aria-hidden="true"
                />
              )}
              <div className="space-y-1 text-sm">
                <p className="font-bold">
                  {currentFeedback.is_correct ? "Jawaban Tepat!" : "Belum Tepat"}
                </p>
                <p>{currentFeedback.feedback}</p>
              </div>
            </div>

            {currentFeedback.xp.awarded > 0 && (
              <div className="flex flex-wrap items-center gap-2 rounded-lg bg-white/80 px-3 py-2 text-xs text-slate-800">
                <Sparkles className="h-4 w-4 text-amber-600" aria-hidden="true" />
                <span>
                  <strong>+{currentFeedback.xp.awarded} XP</strong> (Dasar{" "}
                  {currentFeedback.xp.base} × faktor hint{" "}
                  {currentFeedback.xp.hint_factor} × faktor percobaan{" "}
                  {currentFeedback.xp.attempt_factor}) • Level{" "}
                  {currentFeedback.level}
                </span>
              </div>
            )}

            {currentFeedback.new_badges.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 rounded-lg bg-amber-100 px-3 py-2 text-xs font-bold text-amber-950">
                <Award className="h-4 w-4" aria-hidden="true" />
                <span>
                  Lencana Baru Diraih:{" "}
                  {currentFeedback.new_badges.map((b) => b.name).join(", ")}
                </span>
              </div>
            )}

            {currentFeedback.explanation && (
              <div className="rounded-lg border border-slate-200 bg-white p-3.5 text-sm">
                <p className="mb-1 text-xs font-bold uppercase tracking-wider text-[var(--brand-navy)]">
                  Pembahasan Langkah demi Langkah
                </p>
                <MathText content={currentFeedback.explanation} />
              </div>
            )}
          </div>
        )}

        {/* Navigation between questions */}
        <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
          <button
            type="button"
            disabled={idx === 0}
            onClick={() => {
              setIdx((i) => Math.max(0, i - 1));
              setErrorMsg(null);
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-white px-3.5 py-2 text-sm font-semibold text-[var(--brand-navy)] hover:bg-[var(--bg-subtle)] disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Sebelumnya</span>
          </button>

          <div className="flex gap-1.5">
            {questions.map((item, i) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setIdx(i);
                  setErrorMsg(null);
                }}
                aria-label={`Soal ${i + 1}`}
                className={`h-8 w-8 rounded-lg font-mono text-xs font-bold ${
                  i === idx
                    ? "bg-[var(--brand-navy)] text-white"
                    : solvedMap[item.id]
                    ? "bg-emerald-100 text-emerald-900"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                {i + 1}
              </button>
            ))}
          </div>

          {idx < questions.length - 1 ? (
            <button
              type="button"
              onClick={() => {
                setIdx((i) => Math.min(questions.length - 1, i + 1));
                setErrorMsg(null);
              }}
              className="inline-flex items-center gap-1 rounded-xl bg-[var(--brand-navy)] px-3.5 py-2 text-sm font-semibold text-white hover:opacity-90"
            >
              <span>Berikutnya</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <Link
              href={`/app/modul/${moduleId}`}
              className="inline-flex items-center gap-1 rounded-xl bg-[var(--accent-conservation)] px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
            >
              <span>Selesai {mode === "mission" ? "Misi" : "Latihan"}</span>
            </Link>
          )}
        </div>
      </section>
    </div>
  );
}
