import Link from "next/link";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { computeDescriptiveStats } from "@/lib/domain/ngain";
import { RESEARCH_CONFIG } from "@/lib/config/research";
import {
  AlertTriangle,
  BarChart3,
  Bot,
  CalendarCheck,
  Users,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function TeacherOverviewPage() {
  const admin = createSupabaseAdminClient();
  const todayStr = new Date().toISOString().slice(0, 10);

  const nowIso = new Date().toISOString();

  const [
    { data: cohorts },
    { data: students },
    { count: activeWindowsCount },
    { data: nGainRows },
    { data: aiUsage },
    { data: testQuestions },
  ] = await Promise.all([
    admin.from("cohorts").select("id, name, group_type, join_code, is_active"),
    admin.from("profiles").select("id, cohort_id").eq("role", "student"),
    admin
      .from("cohort_test_windows")
      .select("id", { count: "exact", head: true })
      .lte("opens_at", nowIso)
      .gte("closes_at", nowIso),
    admin.from("v_n_gain").select("group_type, n_gain"),
    admin
      .from("ai_usage_daily")
      .select("requests, tokens_total")
      .eq("day", todayStr),
    admin.from("questions").select("id, form, pair_key").eq("purpose", "test"),
  ]);

  const studentCounts = new Map<string, number>();
  let publicCount = 0;
  for (const s of students ?? []) {
    if (s.cohort_id) {
      studentCounts.set(s.cohort_id, (studentCounts.get(s.cohort_id) ?? 0) + 1);
    } else {
      publicCount += 1;
    }
  }

  const pairForms = new Map<string, Set<string>>();
  for (const q of testQuestions ?? []) {
    if (!q.pair_key || !q.form) continue;
    const set = pairForms.get(q.pair_key) ?? new Set<string>();
    set.add(q.form);
    pairForms.set(q.pair_key, set);
  }
  const unpairedCount = [...pairForms.values()].filter(
    (s) => !(s.has("A") && s.has("B"))
  ).length;

  const activeWindows = activeWindowsCount ?? 0;

  const treatmentStats = computeDescriptiveStats(
    (nGainRows ?? [])
      .filter((r) => r.group_type === "treatment" && r.n_gain !== null)
      .map((r) => Number(r.n_gain))
  );
  const controlStats = computeDescriptiveStats(
    (nGainRows ?? [])
      .filter((r) => r.group_type === "control" && r.n_gain !== null)
      .map((r) => Number(r.n_gain))
  );

  const aiReq = (aiUsage ?? []).reduce((s, r) => s + (r.requests ?? 0), 0);
  const aiBudget = RESEARCH_CONFIG.chatbot.dailyGlobalTurnBudget;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--brand-navy)]">
          Dashboard Guru &amp; Pengelola Penelitian
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Ringkasan kelas penelitian, jendela tes, anggaran AI harian, dan
          perbandingan N-Gain.
        </p>
      </div>

      {/* Warnings */}
      {(unpairedCount > 0 || aiReq >= aiBudget * 0.85) && (
        <div className="space-y-2">
          {unpairedCount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>
                  Terdapat <strong>{unpairedCount}</strong> soal tes yang belum
                  memiliki pasangan Form A dan Form B lengkap.
                </span>
              </div>
              <Link
                href="/guru/soal"
                className="font-bold text-amber-950 underline"
              >
                Kelola Bank Soal →
              </Link>
            </div>
          )}
          {aiReq >= aiBudget * 0.85 && (
            <div className="flex items-center gap-2.5 rounded-2xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-900">
              <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>
                Pemakaian Chatbot AI hari ini mendekati batas anggaran harian (
                {aiReq}/{aiBudget} permintaan).
              </span>
            </div>
          )}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/guru/kelas"
          className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-xs hover:border-[var(--brand-primary)]"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
            <span>Kelas Penelitian</span>
            <Users className="h-4 w-4 text-[var(--brand-primary)]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[var(--brand-navy)]">
            {cohorts?.length ?? 0} Kelas
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Pengguna umum: {publicCount} siswa
          </p>
        </Link>

        <Link
          href="/guru/kelas"
          className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-xs hover:border-[var(--brand-primary)]"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
            <span>Jendela Tes Aktif</span>
            <CalendarCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[var(--brand-navy)]">
            {activeWindows}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Sedang terbuka sekarang
          </p>
        </Link>

        <Link
          href="/guru/analitik"
          className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-xs hover:border-[var(--brand-primary)]"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
            <span>Rerata N-Gain</span>
            <BarChart3 className="h-4 w-4 text-[var(--brand-primary)]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-xl font-bold text-[var(--brand-navy)]">
            E: {treatmentStats.mean} | K: {controlStats.mean}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            n={treatmentStats.n} eksp, n={controlStats.n} kont
          </p>
        </Link>

        <Link
          href="/guru/chat-topik"
          className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-xs hover:border-[var(--brand-primary)]"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
            <span>Anggaran AI Hari Ini</span>
            <Bot className="h-4 w-4 text-amber-600" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[var(--brand-navy)]">
            {aiReq}/{aiBudget}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Permintaan giliran Groq
          </p>
        </Link>
      </div>

      {/* Cohorts Quick Table */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-white p-6 shadow-xs">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[var(--brand-navy)]">
            Daftar Kelas &amp; Kode Gabung
          </h2>
          <Link
            href="/guru/kelas"
            className="text-xs font-semibold text-[var(--brand-primary)] hover:underline"
          >
            Kelola kelas &amp; jadwal →
          </Link>
        </div>

        {!cohorts || cohorts.length === 0 ? (
          <p className="mt-4 text-sm text-[var(--text-muted)]">
            Belum ada kelas penelitian. Buat kelas eksperimen dan kontrol di
            menu Kelas &amp; Jadwal.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b text-xs uppercase text-[var(--text-muted)]">
                <tr>
                  <th className="py-2 pr-4">Kelas</th>
                  <th className="py-2 pr-4">Kelompok</th>
                  <th className="py-2 pr-4">Kode Gabung</th>
                  <th className="py-2 pr-4">Jumlah Siswa</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {cohorts.map((c) => (
                  <tr key={c.id} className="border-b last:border-0">
                    <td className="py-2.5 pr-4 font-bold text-[var(--brand-navy)]">
                      {c.name}
                    </td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          c.group_type === "treatment"
                            ? "bg-blue-50 text-blue-800"
                            : "bg-slate-100 text-slate-800"
                        }`}
                      >
                        {c.group_type === "treatment" ? "Eksperimen" : "Kontrol"}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-mono font-bold">
                      {c.join_code}
                    </td>
                    <td className="py-2.5 pr-4 font-mono">
                      {studentCounts.get(c.id) ?? 0}
                    </td>
                    <td className="py-2.5 text-xs">
                      {c.is_active ? "Aktif" : "Nonaktif"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
