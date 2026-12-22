import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { computeNGain } from "@/lib/domain/ngain";
import { RESEARCH_CONFIG } from "@/lib/config/research";
import { MathText } from "@/components/physics/MathText";
import { CheckCircle2, Clock, XCircle } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function TestResultPage({
  params,
}: {
  params: Promise<{ sid: string }>;
}) {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/masuk");

  const { sid } = await params;
  const admin = createSupabaseAdminClient();

  const { data: session } = await admin
    .from("test_sessions")
    .select(
      "id, student_id, module_id, type, form, status, score, submitted_at, modules(title)"
    )
    .eq("id", sid)
    .maybeSingle();

  if (!session || session.student_id !== ctx.userId) notFound();
  if (session.status !== "submitted") redirect(`/app/tes/${sid}`);

  const [{ data: questions }, { data: attempts }] = await Promise.all([
    admin
      .from("questions")
      .select("id, stem, explanation, science_indicators(code, name)")
      .eq("module_id", session.module_id)
      .eq("purpose", "test")
      .eq("form", session.form)
      .order("created_at", { ascending: true }),
    admin
      .from("attempts")
      .select("question_id, is_correct")
      .eq("test_session_id", sid),
  ]);

  const attemptMap = new Map(
    (attempts ?? []).map((a) => [a.question_id, Boolean(a.is_correct)])
  );

  const indStats = new Map<
    string,
    { code: string; name: string; correct: number; total: number }
  >();
  for (const q of questions ?? []) {
    const ind = q.science_indicators as unknown as {
      code: string;
      name: string;
    };
    const cur = indStats.get(ind.code) ?? {
      code: ind.code,
      name: ind.name,
      correct: 0,
      total: 0,
    };
    cur.total += 1;
    if (attemptMap.get(q.id)) cur.correct += 1;
    indStats.set(ind.code, cur);
  }

  let vsPretest: {
    pretest: number;
    posttest: number;
    nGain: number | null;
    category: string;
  } | null = null;

  if (session.type === "posttest" && typeof session.score === "number") {
    const { data: pre } = await admin
      .from("test_sessions")
      .select("score")
      .eq("student_id", ctx.userId)
      .eq("module_id", session.module_id)
      .eq("type", "pretest")
      .eq("status", "submitted")
      .maybeSingle();

    if (pre && typeof pre.score === "number") {
      const ng = computeNGain(pre.score, session.score);
      vsPretest = {
        pretest: pre.score,
        posttest: session.score,
        nGain: ng.nGain,
        category: ng.category,
      };
    }
  }

  let showExplanation = !RESEARCH_CONFIG.assessment.holdTestExplanationUntilAllFinish;
  if (!showExplanation && ctx.cohortId) {
    const [{ count: cohortTotal }, { count: submittedCount }] = await Promise.all([
      admin
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("cohort_id", ctx.cohortId)
        .eq("role", "student"),
      admin
        .from("test_sessions")
        .select("id, profiles!inner(cohort_id)", { count: "exact", head: true })
        .eq("module_id", session.module_id)
        .eq("type", session.type)
        .eq("status", "submitted")
        .eq("profiles.cohort_id", ctx.cohortId),
    ]);
    if (
      typeof cohortTotal === "number" &&
      cohortTotal > 0 &&
      submittedCount === cohortTotal
    ) {
      showExplanation = true;
    }
  }

  const modObj = session.modules as unknown as { title?: string } | null;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href={`/app/modul/${session.module_id}`}
            className="text-sm font-semibold text-[var(--brand-primary)] hover:underline"
          >
            ← Kembali ke Detail Modul
          </Link>
          <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-xs font-semibold text-slate-700">
            {session.type.toUpperCase()} • Form {session.form}
          </span>
        </div>

        <h1 className="mt-3 text-2xl font-bold text-[var(--brand-navy)]">
          Hasil {session.type === "pretest" ? "Pretest" : "Posttest"}:{" "}
          {modObj?.title ?? "Modul"}
        </h1>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <p className="text-xs font-semibold uppercase text-[var(--text-muted)]">
              Skor Anda
            </p>
            <p className="mt-1 font-mono text-3xl font-extrabold text-[var(--brand-navy)]">
              {session.score ?? 0}
              <span className="text-base font-normal text-[var(--text-muted)]">
                /100
              </span>
            </p>
          </div>

          {vsPretest && (
            <>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                <p className="text-xs font-semibold uppercase text-[var(--text-muted)]">
                  Perubahan vs Pretest
                </p>
                <p className="mt-1 font-mono text-2xl font-bold text-[var(--brand-primary)]">
                  {vsPretest.pretest} → {vsPretest.posttest}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                <p className="text-xs font-semibold uppercase text-[var(--text-muted)]">
                  N-Gain
                </p>
                <p className="mt-1 font-mono text-2xl font-bold text-emerald-700">
                  {vsPretest.nGain !== null ? vsPretest.nGain.toFixed(2) : "—"}
                </p>
                <p className="text-xs capitalize text-[var(--text-muted)]">
                  Kategori:{" "}
                  {vsPretest.category === "excluded_ceiling"
                    ? "Skor awal 100 (khusus)"
                    : vsPretest.category}
                </p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Per Indicator Summary */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-white p-6 shadow-xs">
        <h2 className="text-base font-bold text-[var(--brand-navy)]">
          Ringkasan per Indikator Literasi Sains
        </h2>
        <div className="mt-4 space-y-3">
          {[...indStats.values()].map((ind) => {
            const pct =
              ind.total > 0 ? Math.round((ind.correct / ind.total) * 100) : 0;
            return (
              <div key={ind.code}>
                <div className="mb-1 flex justify-between text-xs font-semibold">
                  <span className="text-[var(--brand-navy)]">
                    {ind.code}: {ind.name}
                  </span>
                  <span className="font-mono text-[var(--text-muted)]">
                    {ind.correct}/{ind.total} ({pct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-[var(--brand-primary)]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Review List */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[var(--brand-navy)]">
            Tinjauan Butir Soal
          </h2>
          {!showExplanation && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Pembahasan ditahan sampai seluruh siswa kelas selesai</span>
            </span>
          )}
        </div>

        <div className="mt-4 space-y-3">
          {(questions ?? []).map((q, idx) => {
            const ok = attemptMap.get(q.id) ?? false;
            return (
              <div
                key={q.id}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4"
              >
                <div className="flex items-start gap-2.5">
                  {ok ? (
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
                      aria-hidden="true"
                    />
                  ) : (
                    <XCircle
                      className="mt-0.5 h-4 w-4 shrink-0 text-rose-700"
                      aria-hidden="true"
                    />
                  )}
                  <div className="flex-1 text-sm">
                    <p className="font-semibold text-[var(--brand-navy)]">
                      Butir #{idx + 1} • {ok ? "Benar" : "Perlu ditinjau"}
                    </p>
                    <MathText content={q.stem} className="mt-1 text-xs" />
                    {showExplanation && q.explanation && (
                      <div className="mt-2 rounded-lg bg-white p-3 text-xs">
                        <strong className="text-[var(--brand-navy)]">
                          Pembahasan:
                        </strong>
                        <MathText content={q.explanation} className="mt-1" />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
