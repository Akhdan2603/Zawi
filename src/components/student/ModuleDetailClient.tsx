"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Dumbbell,
  FlaskConical,
  Loader2,
  Lock,
  Play,
  Target,
  Video,
} from "lucide-react";
import type { ComputedModuleSummary } from "@/lib/domain/modules";
import type { StudentAccountType } from "@/types/database";

interface MaterialItem {
  id: string;
  type: "text" | "video" | "simulation" | "flashcard";
  title: string;
  is_required: boolean;
  order_no: number;
  completed: boolean;
}

interface MissionItem {
  id: string;
  title: string;
  scenario: string;
  xp_reward: number;
  is_required: boolean;
  order_no: number;
  status: string;
  best_score: number;
}

interface TestWindowInfo {
  id: string;
  opens_at: string;
  closes_at: string;
}

interface TestSessionInfo {
  id: string;
  form: "A" | "B";
  status: "in_progress" | "submitted";
  score: number | null;
}

interface ModuleDetailClientProps {
  moduleSummary: ComputedModuleSummary;
  accountType: StudentAccountType;
  materials: MaterialItem[];
  missions: MissionItem[];
  practiceCount: number;
  pretest: TestSessionInfo | null;
  posttest: TestSessionInfo | null;
  windows: {
    pretest: TestWindowInfo | null;
    posttest: TestWindowInfo | null;
  };
}

function formatDateRange(win: TestWindowInfo | null) {
  if (!win) return "Belum dijadwalkan oleh guru";
  const fmt = new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  return `${fmt.format(new Date(win.opens_at))} – ${fmt.format(
    new Date(win.closes_at)
  )}`;
}

export function ModuleDetailClient({
  moduleSummary,
  accountType,
  materials,
  missions,
  practiceCount,
  pretest,
  posttest,
  windows,
}: ModuleDetailClientProps) {
  const router = useRouter();
  const isControl = accountType === "kontrol";
  const isGeneral = accountType === "umum";

  const defaultTab = isControl
    ? "tes"
    : moduleSummary.learning_unlocked
    ? "materi"
    : "tes";

  const [tab, setTab] = useState<"materi" | "misi" | "latihan" | "tes">(
    defaultTab
  );
  const [startingTest, setStartingTest] = useState<"pretest" | "posttest" | null>(
    null
  );
  const [testError, setTestError] = useState<string | null>(null);

  async function handleStartTest(type: "pretest" | "posttest") {
    setTestError(null);
    setStartingTest(type);
    try {
      const res = await fetch("/api/tests/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ module_id: moduleSummary.id, type }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTestError(data?.error?.message ?? "Tidak dapat memulai sesi tes.");
        setStartingTest(null);
        return;
      }
      router.push(`/app/tes/${data.session_id}`);
    } catch {
      setTestError("Gagal menghubungi server. Periksa koneksi Anda.");
      setStartingTest(null);
    }
  }

  const tabs = isControl
    ? [{ id: "tes" as const, label: "Tes Penelitian", icon: ClipboardCheck }]
    : [
        { id: "materi" as const, label: "Materi", icon: BookOpen },
        { id: "misi" as const, label: "Misi", icon: Target },
        { id: "latihan" as const, label: "Latihan", icon: Dumbbell },
        ...(!isGeneral
          ? [{ id: "tes" as const, label: "Tes", icon: ClipboardCheck }]
          : []),
      ];

  const materialIcon = (t: MaterialItem["type"]) => {
    if (t === "video") return Video;
    if (t === "simulation") return FlaskConical;
    return BookOpen;
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/app/modul"
            className="text-sm font-semibold text-[var(--brand-primary)] hover:underline"
          >
            ← Kembali ke Daftar Modul
          </Link>
          <span className="font-mono text-xs font-bold text-[var(--text-muted)]">
            Progres: {moduleSummary.progress_pct}%
          </span>
        </div>

        <h1 className="mt-3 text-2xl font-bold text-[var(--brand-navy)]">
          {moduleSummary.title}
        </h1>
        <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
          {moduleSummary.learning_objective}
        </p>

        <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-[var(--brand-primary)] transition-all"
            style={{ width: `${moduleSummary.progress_pct}%` }}
          />
        </div>

        {moduleSummary.lock_reason && !isControl && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900">
            <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{moduleSummary.lock_reason}</span>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Bagian modul"
        className="flex gap-2 overflow-x-auto border-b border-[var(--border-subtle)] pb-2"
      >
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                active
                  ? "bg-[var(--brand-navy)] text-white"
                  : "bg-white text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {tab === "materi" && !isControl && (
        <section className="space-y-3">
          {!moduleSummary.learning_unlocked ? (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-white p-6 text-center text-sm text-[var(--text-secondary)]">
              Materi masih terkunci. {moduleSummary.lock_reason}
            </div>
          ) : materials.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-white p-6 text-center text-sm text-[var(--text-muted)]">
              Belum ada materi pada modul ini.
            </div>
          ) : (
            materials.map((mat) => {
              const Icon = materialIcon(mat.type);
              return (
                <Link
                  key={mat.id}
                  href={`/app/modul/${moduleSummary.id}/materi/${mat.id}`}
                  className="flex items-center justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-white p-4 shadow-xs transition hover:border-[var(--brand-primary)]"
                >
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        mat.completed
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-blue-50 text-[var(--brand-primary)]"
                      }`}
                    >
                      {mat.completed ? (
                        <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      )}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm font-bold text-[var(--brand-navy)] sm:text-base">
                          {mat.title}
                        </h2>
                        {mat.is_required && (
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                            Wajib
                          </span>
                        )}
                      </div>
                      <p className="text-xs capitalize text-[var(--text-muted)]">
                        Tipe: {mat.type} •{" "}
                        {mat.completed ? "Sudah selesai" : "Belum dibaca"}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-sm font-semibold text-[var(--brand-primary)]">
                    Buka →
                  </span>
                </Link>
              );
            })
          )}
        </section>
      )}

      {tab === "misi" && !isControl && (
        <section className="space-y-3">
          {!moduleSummary.learning_unlocked ? (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-white p-6 text-center text-sm text-[var(--text-secondary)]">
              Misi masih terkunci. {moduleSummary.lock_reason}
            </div>
          ) : missions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-white p-6 text-center text-sm text-[var(--text-muted)]">
              Belum ada misi pada modul ini.
            </div>
          ) : (
            missions.map((mis) => (
              <div
                key={mis.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-xs sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-[var(--brand-navy)]">
                      {mis.title}
                    </h2>
                    {mis.status === "completed" && (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                        Selesai (Skor: {mis.best_score}%)
                      </span>
                    )}
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-amber-800">
                      +{mis.xp_reward} XP Bonus
                    </span>
                  </div>
                  <p className="text-sm text-[var(--text-secondary)]">
                    {mis.scenario}
                  </p>
                </div>

                <Link
                  href={`/app/modul/${moduleSummary.id}/misi/${mis.id}`}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-primary-hover)]"
                >
                  <Play className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {mis.status === "completed" ? "Ulangi Latihan" : "Mulai Misi"}
                  </span>
                </Link>
              </div>
            ))
          )}
        </section>
      )}

      {tab === "latihan" && !isControl && (
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-white p-6 shadow-xs">
          <h2 className="text-lg font-bold text-[var(--brand-navy)]">
            Kuis Latihan Akhir Modul
          </h2>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
            Uji pemahaman mandiri menggunakan soal latihan khusus (terpisah dari
            bank soal pretest/posttest) lengkap dengan pembahasan dan petunjuk.
          </p>
          <p className="mt-2 font-mono text-xs text-[var(--text-muted)]">
            Tersedia: {practiceCount} soal latihan
          </p>
          {moduleSummary.learning_unlocked && practiceCount > 0 ? (
            <Link
              href={`/app/modul/${moduleSummary.id}/latihan`}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[var(--brand-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-primary-hover)]"
            >
              <span>Mulai Kuis Latihan</span>
            </Link>
          ) : (
            <p className="mt-4 text-xs text-amber-800">
              {!moduleSummary.learning_unlocked
                ? moduleSummary.lock_reason
                : "Belum ada soal latihan pada modul ini."}
            </p>
          )}
        </section>
      )}

      {tab === "tes" && !isGeneral && (
        <section className="space-y-4">
          {testError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{testError}</span>
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            {/* Pretest Card */}
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[var(--brand-navy)]">
                  Pretest Modul {moduleSummary.order_no}
                </h2>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-slate-700">
                  {pretest ? `Form ${pretest.form}` : "Acak A/B"}
                </span>
              </div>
              <p className="mt-2 text-xs text-[var(--text-muted)]">
                Jadwal: {formatDateRange(windows.pretest)}
              </p>

              {pretest?.status === "submitted" ? (
                <div className="mt-4 space-y-3">
                  <p className="text-sm font-semibold text-emerald-700">
                    Selesai • Skor: {pretest.score ?? 0}/100
                  </p>
                  <Link
                    href={`/app/tes/${pretest.id}/hasil`}
                    className="inline-block rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-sm font-semibold text-[var(--brand-navy)] hover:bg-[var(--bg-subtle)]"
                  >
                    Lihat Hasil Pretest
                  </Link>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={startingTest !== null}
                  onClick={() => handleStartTest("pretest")}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-primary-hover)] disabled:opacity-60"
                >
                  {startingTest === "pretest" && (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  )}
                  <span>
                    {pretest?.status === "in_progress"
                      ? "Lanjutkan Pretest"
                      : "Mulai Pretest"}
                  </span>
                </button>
              )}
            </div>

            {/* Posttest Card */}
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[var(--brand-navy)]">
                  Posttest Modul {moduleSummary.order_no}
                </h2>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-slate-700">
                  {posttest
                    ? `Form ${posttest.form}`
                    : pretest
                    ? `Form ${pretest.form === "A" ? "B" : "A"}`
                    : "Form Lawan"}
                </span>
              </div>
              <p className="mt-2 text-xs text-[var(--text-muted)]">
                Jadwal: {formatDateRange(windows.posttest)}
              </p>

              {posttest?.status === "submitted" ? (
                <div className="mt-4 space-y-3">
                  <p className="text-sm font-semibold text-emerald-700">
                    Selesai • Skor: {posttest.score ?? 0}/100
                  </p>
                  <Link
                    href={`/app/tes/${posttest.id}/hasil`}
                    className="inline-block rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-sm font-semibold text-[var(--brand-navy)] hover:bg-[var(--bg-subtle)]"
                  >
                    Lihat Hasil &amp; N-Gain
                  </Link>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={startingTest !== null}
                  onClick={() => handleStartTest("posttest")}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[var(--brand-navy)] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
                >
                  {startingTest === "posttest" && (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  )}
                  <span>
                    {posttest?.status === "in_progress"
                      ? "Lanjutkan Posttest"
                      : "Mulai Posttest"}
                  </span>
                </button>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
