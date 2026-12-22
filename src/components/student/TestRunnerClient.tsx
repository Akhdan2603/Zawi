"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MathText } from "@/components/physics/MathText";
import type { AnswerType, QuestionStimulus } from "@/types/database";
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
  ShieldAlert,
} from "lucide-react";

interface TestQuestionItem {
  id: string;
  stem: string;
  stimulus: QuestionStimulus | null;
  answer_type: AnswerType;
  options: Array<{ id: string; label: string; text: string }>;
  saved_answer: {
    selected_option_id: string | null;
    answer_text: string | null;
  } | null;
}

interface TestRunnerClientProps {
  session: {
    id: string;
    module_id: string;
    module_title: string;
    type: "pretest" | "posttest";
    form: "A" | "B";
  };
  questions: TestQuestionItem[];
}

export function TestRunnerClient({ session, questions }: TestRunnerClientProps) {
  const router = useRouter();
  const [idx, setIdx] = useState(0);
  const [selectedMap, setSelectedMap] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const q of questions) {
      if (q.saved_answer?.selected_option_id) {
        map[q.id] = q.saved_answer.selected_option_id;
      }
    }
    return map;
  });
  const [numericMap, setNumericMap] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const q of questions) {
      if (q.saved_answer?.answer_text) {
        map[q.id] = q.saved_answer.answer_text;
      }
    }
    return map;
  });
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">(
    "saved"
  );
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Posttest contamination survey state (FR-TST-07)
  const [usedOutsideClass, setUsedOutsideClass] = useState<boolean | null>(null);
  const [usedOtherAi, setUsedOtherAi] = useState<boolean | null>(null);
  const [studyMinutes, setStudyMinutes] = useState("0");
  const [notes, setNotes] = useState("");

  if (questions.length === 0) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-900">
        Belum ada soal tes tersedia pada sesi ini. Hubungi guru kelas.
      </div>
    );
  }

  const q = questions[idx];
  const answeredCount = questions.filter((item) =>
    item.answer_type === "mcq"
      ? Boolean(selectedMap[item.id])
      : Boolean(numericMap[item.id]?.trim())
  ).length;

  async function autosaveAnswer(
    questionId: string,
    payload: { selected_option_id?: string; answer_text?: string }
  ) {
    setSaveState("saving");
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/tests/${session.id}/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question_id: questionId, ...payload }),
      });
      if (!res.ok) {
        setSaveState("error");
        return;
      }
      setSaveState("saved");
    } catch {
      setSaveState("error");
    }
  }

  async function handleFinalSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (session.type === "posttest") {
      if (usedOutsideClass === null || usedOtherAi === null) {
        setErrorMsg("Mohon lengkapi angket singkat sebelum mengirim posttest.");
        return;
      }
    }

    setSubmitting(true);
    try {
      const body =
        session.type === "posttest"
          ? {
              survey: {
                used_site_outside_class: usedOutsideClass,
                used_other_ai: usedOtherAi,
                study_minutes_outside: Math.max(0, Number(studyMinutes) || 0),
                notes: notes.trim() || null,
              },
            }
          : {};

      const res = await fetch(`/api/tests/${session.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error?.message ?? "Gagal mengirim tes.");
        setSubmitting(false);
        return;
      }
      router.push(`/app/tes/${session.id}/hasil`);
      router.refresh();
    } catch {
      setErrorMsg("Kesalahan jaringan saat mengirim tes. Coba lagi.");
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Test Header & Rules Banner (No Hint, No Chatbot, No XP) */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-mono text-xs font-bold uppercase text-[var(--brand-primary)]">
              {session.type === "pretest" ? "Pretest" : "Posttest"} • Form{" "}
              {session.form}
            </span>
            <h1 className="text-lg font-bold text-[var(--brand-navy)] sm:text-xl">
              {session.module_title}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <span
              aria-live="polite"
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                saveState === "saving"
                  ? "bg-amber-50 text-amber-800"
                  : saveState === "error"
                  ? "bg-rose-50 text-rose-800"
                  : "bg-emerald-50 text-emerald-800"
              }`}
            >
              {saveState === "saving" ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  <span>Menyimpan...</span>
                </>
              ) : saveState === "error" ? (
                <span>Gagal simpan otomatis</span>
              ) : (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Tersimpan</span>
                </>
              )}
            </span>
            <span className="font-mono text-xs font-bold text-[var(--text-muted)]">
              Soal {idx + 1} / {questions.length}
            </span>
          </div>
        </div>

        <div className="mt-3 flex items-start gap-2 rounded-xl bg-slate-100 px-3.5 py-2.5 text-xs text-slate-800">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <span>
            Aturan tes: petunjuk dan chatbot dinonaktifkan selama sesi tes.
            Jawaban Anda tersimpan otomatis. Tes hanya dapat dikumpulkan satu
            kali.
          </span>
        </div>
      </div>

      {/* Single Question Card */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-sm sm:p-7">
        {q.stimulus && q.stimulus.type === "table" && q.stimulus.headers && (
          <div className="mb-5 overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
            {q.stimulus.title && (
              <div className="border-b border-[var(--border-subtle)] bg-slate-50 px-4 py-2 text-xs font-bold text-[var(--brand-navy)]">
                {q.stimulus.title}
              </div>
            )}
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold">
                <tr>
                  {q.stimulus.headers.map((h, i) => (
                    <th key={i} className="border-b px-3 py-2">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(q.stimulus.rows ?? []).map((r, rIdx) => (
                  <tr key={rIdx} className="border-b last:border-0">
                    {r.map((cell, cIdx) => (
                      <td key={cIdx} className="px-3 py-2">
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

        <div className="mt-5">
          {q.answer_type === "mcq" ? (
            <div className="space-y-2.5" role="radiogroup" aria-label="Pilihan tes">
              {q.options.map((opt) => {
                const chosen = selectedMap[q.id] === opt.id;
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
                      name={`test-q-${q.id}`}
                      value={opt.id}
                      checked={chosen}
                      onChange={() => {
                        setSelectedMap((prev) => ({ ...prev, [q.id]: opt.id }));
                        void autosaveAnswer(q.id, {
                          selected_option_id: opt.id,
                        });
                      }}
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
                htmlFor={`test-num-${q.id}`}
                className="mb-1.5 block text-xs font-semibold uppercase text-[var(--text-muted)]"
              >
                Jawaban Numerik
              </label>
              <input
                id={`test-num-${q.id}`}
                type="text"
                inputMode="decimal"
                value={numericMap[q.id] ?? ""}
                onChange={(e) => {
                  const val = e.target.value;
                  setNumericMap((prev) => ({ ...prev, [q.id]: val }));
                }}
                onBlur={(e) => {
                  void autosaveAnswer(q.id, { answer_text: e.target.value });
                }}
                placeholder="Masukkan angka jawaban"
                className="w-full max-w-xs rounded-xl border border-[var(--border-subtle)] px-4 py-2.5 font-mono text-sm"
              />
            </div>
          )}
        </div>

        {/* Question Number Navigation & Submit Button */}
        <div className="mt-7 space-y-4 border-t border-slate-100 pt-5">
          <div className="flex flex-wrap gap-1.5">
            {questions.map((item, i) => {
              const filled =
                item.answer_type === "mcq"
                  ? Boolean(selectedMap[item.id])
                  : Boolean(numericMap[item.id]?.trim());
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setIdx(i)}
                  className={`h-9 w-9 rounded-lg font-mono text-xs font-bold ${
                    i === idx
                      ? "bg-[var(--brand-navy)] text-white"
                      : filled
                      ? "bg-blue-100 text-blue-900"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => setIdx((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] px-3.5 py-2 text-sm font-semibold text-[var(--brand-navy)] disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span>Sebelumnya</span>
              </button>
              <button
                type="button"
                disabled={idx === questions.length - 1}
                onClick={() =>
                  setIdx((i) => Math.min(questions.length - 1, i + 1))
                }
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] px-3.5 py-2 text-sm font-semibold text-[var(--brand-navy)] disabled:opacity-40"
              >
                <span>Berikutnya</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowConfirm(true)}
              className="rounded-xl bg-[var(--accent-conservation)] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90"
            >
              Kirim Tes ({answeredCount}/{questions.length} terisi)
            </button>
          </div>
        </div>
      </section>

      {/* Confirmation & Posttest Contamination Survey Modal */}
      {showConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-test-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
        >
          <form
            onSubmit={handleFinalSubmit}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
          >
            <h2
              id="confirm-test-title"
              className="text-lg font-bold text-[var(--brand-navy)]"
            >
              Konfirmasi Pengumpulan{" "}
              {session.type === "pretest" ? "Pretest" : "Posttest"}
            </h2>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              Anda telah menjawab {answeredCount} dari {questions.length} soal.
              Setelah dikirim, tes tidak dapat diulang atau diubah.
            </p>

            {errorMsg && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}

            {session.type === "posttest" && (
              <div className="mt-5 space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--brand-primary)]">
                  Angket Singkat Pasca-Posttest (Wajib untuk Penelitian)
                </p>

                <div>
                  <p className="text-sm font-semibold text-[var(--brand-navy)]">
                    1. Apakah Anda memakai website ini di luar akun/kelas
                    penelitian Anda?
                  </p>
                  <div className="mt-2 flex gap-4 text-sm">
                    <label className="flex items-center gap-1.5">
                      <input
                        type="radio"
                        name="outside_site"
                        checked={usedOutsideClass === true}
                        onChange={() => setUsedOutsideClass(true)}
                      />
                      <span>Ya</span>
                    </label>
                    <label className="flex items-center gap-1.5">
                      <input
                        type="radio"
                        name="outside_site"
                        checked={usedOutsideClass === false}
                        onChange={() => setUsedOutsideClass(false)}
                      />
                      <span>Tidak</span>
                    </label>
                  </div>
                </div>

                <div>
                  <p className="text-sm font-semibold text-[var(--brand-navy)]">
                    2. Apakah Anda menggunakan chatbot AI lain (seperti ChatGPT,
                    Gemini, dll.) untuk belajar topik modul ini?
                  </p>
                  <div className="mt-2 flex gap-4 text-sm">
                    <label className="flex items-center gap-1.5">
                      <input
                        type="radio"
                        name="other_ai"
                        checked={usedOtherAi === true}
                        onChange={() => setUsedOtherAi(true)}
                      />
                      <span>Ya</span>
                    </label>
                    <label className="flex items-center gap-1.5">
                      <input
                        type="radio"
                        name="other_ai"
                        checked={usedOtherAi === false}
                        onChange={() => setUsedOtherAi(false)}
                      />
                      <span>Tidak</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="study_minutes"
                    className="block text-sm font-semibold text-[var(--brand-navy)]"
                  >
                    3. Perkiraan lama belajar mandiri materi ini di luar jam
                    kelas (menit):
                  </label>
                  <input
                    id="study_minutes"
                    type="number"
                    min={0}
                    max={2000}
                    required
                    value={studyMinutes}
                    onChange={(e) => setStudyMinutes(e.target.value)}
                    className="mt-1.5 w-32 rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-1.5 font-mono text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="survey_notes"
                    className="block text-xs font-semibold text-[var(--text-secondary)]"
                  >
                    Catatan tambahan (opsional):
                  </label>
                  <textarea
                    id="survey_notes"
                    rows={2}
                    maxLength={500}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-white p-2 text-sm"
                  />
                </div>
              </div>
            )}

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setShowConfirm(false)}
                className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-sm font-semibold text-[var(--brand-navy)]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-conservation)] px-5 py-2 text-sm font-semibold text-white disabled:opacity-60"
              >
                {submitting && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                <span>Ya, Kumpulkan Sekarang</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
