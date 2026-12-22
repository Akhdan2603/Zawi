"use client";

import { useEffect, useState } from "react";
import { Download, Loader2 } from "lucide-react";

interface GroupSummary {
  n: number;
  n_valid_ngain: number;
  mean_pre: number;
  mean_post: number;
  mean_ngain: number;
  sd_ngain: number;
}

interface IndicatorStat {
  indicator: string;
  name: string;
  test_type: string;
  n: number;
  pct_correct: number;
}

interface SurveyStat {
  total_responses: number;
  used_site_outside_class: number;
  control_used_site_outside_class: number;
  used_other_ai: number;
  avg_study_minutes_outside: number;
}

export default function TeacherAnalyticsPage() {
  const [modules, setModules] = useState<Array<{ id: string; title: string }>>([]);
  const [cohorts, setCohorts] = useState<Array<{ id: string; name: string }>>([]);
  const [moduleId, setModuleId] = useState("");
  const [cohortId, setCohortId] = useState("");

  const [byGroup, setByGroup] = useState<{
    treatment: GroupSummary;
    control: GroupSummary;
  } | null>(null);
  const [indicators, setIndicators] = useState<IndicatorStat[]>([]);
  const [survey, setSurvey] = useState<SurveyStat | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/teacher/modules", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/teacher/cohorts", { cache: "no-store" }).then((r) => r.json()),
    ])
      .then(([mData, cData]) => {
        setModules(mData.modules ?? []);
        setCohorts(cData.cohorts ?? []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    const qs = new URLSearchParams();
    if (moduleId) qs.set("module_id", moduleId);
    if (cohortId) qs.set("cohort_id", cohortId);

    Promise.all([
      fetch(`/api/teacher/analytics/ngain?${qs.toString()}`, { cache: "no-store" }),
      fetch(`/api/teacher/analytics/indicators?${qs.toString()}`, { cache: "no-store" }),
      fetch(`/api/teacher/analytics/survey?${qs.toString()}`, { cache: "no-store" }),
    ])
      .then(async ([nRes, iRes, sRes]) => {
        if (!active) return;
        const [nData, iData, sData] = await Promise.all([
          nRes.json(),
          iRes.json(),
          sRes.json(),
        ]);
        if (!active) return;
        if (nRes.ok) setByGroup(nData.by_group ?? null);
        if (iRes.ok) setIndicators(iData.indicators ?? []);
        if (sRes.ok) setSurvey(sData);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [cohortId, moduleId]);

  const exportUrl = `/api/teacher/export.csv?${new URLSearchParams({
    ...(moduleId ? { module_id: moduleId } : {}),
    ...(cohortId ? { cohort_id: cohortId } : {}),
  }).toString()}`;

  const categoryLabel = (ng: number) =>
    ng >= 0.7 ? "Tinggi" : ng >= 0.3 ? "Sedang" : "Rendah";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--brand-navy)]">
            Analitik N-Gain &amp; Literasi Sains
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Perbandingan kelompok eksperimen vs kontrol (hanya siswa berkelas;
            pretest = 100 dikecualikan dari N-Gain).
          </p>
        </div>
        <a
          href={exportUrl}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-primary-hover)]"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>Ekspor CSV Anonim</span>
        </a>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 rounded-2xl border border-[var(--border-subtle)] bg-white p-4 shadow-xs">
        <select
          aria-label="Filter kelas"
          value={cohortId}
          onChange={(e) => setCohortId(e.target.value)}
          className="rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-sm"
        >
          <option value="">Semua Kelas</option>
          {cohorts.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter modul"
          value={moduleId}
          onChange={(e) => setModuleId(e.target.value)}
          className="rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-sm"
        >
          <option value="">Semua Modul</option>
          {modules.map((m) => (
            <option key={m.id} value={m.id}>
              {m.title}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-[var(--text-muted)]">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>Menghitung statistik penelitian...</span>
        </div>
      ) : (
        <>
          {/* N-Gain Table (Wireframe 14.6 PDF) */}
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-xs">
            <h2 className="text-base font-bold text-[var(--brand-navy)]">
              Statistik Pretest, Posttest, dan N-Gain
            </h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b text-xs uppercase text-[var(--text-muted)]">
                  <tr>
                    <th className="py-2 pr-4">Kelompok</th>
                    <th className="py-2 pr-4">n</th>
                    <th className="py-2 pr-4">Rerata Pretest</th>
                    <th className="py-2 pr-4">Rerata Posttest</th>
                    <th className="py-2 pr-4">Rerata N-Gain</th>
                    <th className="py-2 pr-4">SD N-Gain</th>
                    <th className="py-2">Kategori Hake</th>
                  </tr>
                </thead>
                <tbody>
                  {byGroup && (
                    <>
                      <tr className="border-b">
                        <td className="py-2.5 pr-4 font-bold text-blue-900">
                          Eksperimen
                        </td>
                        <td className="py-2.5 pr-4 font-mono">
                          {byGroup.treatment.n}
                        </td>
                        <td className="py-2.5 pr-4 font-mono">
                          {byGroup.treatment.mean_pre}
                        </td>
                        <td className="py-2.5 pr-4 font-mono">
                          {byGroup.treatment.mean_post}
                        </td>
                        <td className="py-2.5 pr-4 font-mono font-bold text-emerald-700">
                          {byGroup.treatment.mean_ngain}
                        </td>
                        <td className="py-2.5 pr-4 font-mono">
                          {byGroup.treatment.sd_ngain}
                        </td>
                        <td className="py-2.5 font-semibold">
                          {categoryLabel(byGroup.treatment.mean_ngain)}
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2.5 pr-4 font-bold text-slate-800">
                          Kontrol
                        </td>
                        <td className="py-2.5 pr-4 font-mono">
                          {byGroup.control.n}
                        </td>
                        <td className="py-2.5 pr-4 font-mono">
                          {byGroup.control.mean_pre}
                        </td>
                        <td className="py-2.5 pr-4 font-mono">
                          {byGroup.control.mean_post}
                        </td>
                        <td className="py-2.5 pr-4 font-mono font-bold">
                          {byGroup.control.mean_ngain}
                        </td>
                        <td className="py-2.5 pr-4 font-mono">
                          {byGroup.control.sd_ngain}
                        </td>
                        <td className="py-2.5 font-semibold">
                          {categoryLabel(byGroup.control.mean_ngain)}
                        </td>
                      </tr>
                    </>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Indicator Breakdown & Contamination Survey */}
          <div className="grid gap-6 md:grid-cols-2">
            <section className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-xs">
              <h2 className="text-base font-bold text-[var(--brand-navy)]">
                Capaian per Indikator Literasi Sains
              </h2>
              {indicators.length === 0 ? (
                <p className="mt-3 text-sm text-[var(--text-muted)]">
                  Belum ada data tes terkumpul.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {indicators.map((ind) => (
                    <div key={`${ind.indicator}-${ind.test_type}`}>
                      <div className="mb-1 flex justify-between text-xs font-semibold">
                        <span>
                          {ind.indicator} ({ind.test_type.toUpperCase()})
                        </span>
                        <span className="font-mono">{ind.pct_correct}%</span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-[var(--brand-primary)]"
                          style={{ width: `${ind.pct_correct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-xs">
              <h2 className="text-base font-bold text-[var(--brand-navy)]">
                Ringkasan Angket Kontaminasi Pasca-Posttest
              </h2>
              {!survey || survey.total_responses === 0 ? (
                <p className="mt-3 text-sm text-[var(--text-muted)]">
                  Belum ada respons angket pasca-posttest.
                </p>
              ) : (
                <dl className="mt-4 space-y-2.5 text-sm">
                  <div className="flex justify-between rounded-xl bg-[var(--bg-canvas)] px-3.5 py-2">
                    <dt>Total Responden</dt>
                    <dd className="font-mono font-bold">
                      {survey.total_responses}
                    </dd>
                  </div>
                  <div className="flex justify-between rounded-xl bg-[var(--bg-canvas)] px-3.5 py-2">
                    <dt>Siswa Kontrol Pakai Website di Luar Kelas</dt>
                    <dd className="font-mono font-bold text-rose-700">
                      {survey.control_used_site_outside_class}
                    </dd>
                  </div>
                  <div className="flex justify-between rounded-xl bg-[var(--bg-canvas)] px-3.5 py-2">
                    <dt>Memakai Chatbot AI Lain</dt>
                    <dd className="font-mono font-bold">
                      {survey.used_other_ai}
                    </dd>
                  </div>
                  <div className="flex justify-between rounded-xl bg-[var(--bg-canvas)] px-3.5 py-2">
                    <dt>Rerata Belajar Mandiri di Luar Kelas</dt>
                    <dd className="font-mono font-bold">
                      {survey.avg_study_minutes_outside} menit
                    </dd>
                  </div>
                </dl>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
