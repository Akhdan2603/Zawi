import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getStudentModulesSummary } from "@/lib/server/student-data";
import {
  computeLevelFromXp,
  xpThresholdForLevel,
} from "@/lib/domain/gamification";
import { Sparkles, TrendingUp } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function StudentProgressPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/masuk");

  const admin = createSupabaseAdminClient();
  const [{ modules }, { data: xpRows }, { data: testRows }] = await Promise.all([
    getStudentModulesSummary(ctx),
    admin
      .from("xp_transactions")
      .select("id, source_type, source_id, xp, created_at")
      .eq("student_id", ctx.userId)
      .order("created_at", { ascending: false })
      .limit(40),
    admin
      .from("test_sessions")
      .select("id, type, form, status, score, submitted_at, modules(title)")
      .eq("student_id", ctx.userId)
      .order("started_at", { ascending: false }),
  ]);

  const totalXp = (xpRows ?? []).reduce((s, r) => s + (r.xp ?? 0), 0);
  const level = computeLevelFromXp(totalXp);
  const nextXp = xpThresholdForLevel(level + 1);

  const fmt = new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-[var(--brand-navy)]">
              Progres &amp; Riwayat Belajar
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Transparansi perolehan XP, level, progres modul, dan riwayat tes.
            </p>
          </div>
          <div className="rounded-xl bg-[var(--bg-subtle)] px-4 py-2.5 text-right">
            <p className="font-mono text-xs font-semibold text-[var(--brand-primary)]">
              Level {level} • {totalXp} XP
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              Target Level {level + 1}: {nextXp} XP
            </p>
          </div>
        </div>
      </div>

      {/* Progres per Modul */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2 text-base font-bold text-[var(--brand-navy)]">
          <TrendingUp className="h-5 w-5 text-[var(--brand-primary)]" aria-hidden="true" />
          <h2>Progres per Modul</h2>
        </div>

        <div className="mt-4 space-y-4">
          {modules.map((m) => (
            <div key={m.id}>
              <div className="mb-1 flex justify-between text-sm font-semibold">
                <span className="text-[var(--brand-navy)]">{m.title}</span>
                <span className="font-mono text-xs text-[var(--text-muted)]">
                  {m.progress_pct}%
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-[var(--brand-primary)]"
                  style={{ width: `${m.progress_pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Riwayat Tes */}
      {ctx.accountType !== "umum" && (
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-[var(--brand-navy)]">
            Riwayat Pretest &amp; Posttest
          </h2>
          {!testRows || testRows.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--text-muted)]">
              Belum ada sesi tes yang diikuti.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b text-xs uppercase text-[var(--text-muted)]">
                  <tr>
                    <th className="py-2 pr-4">Modul</th>
                    <th className="py-2 pr-4">Tipe</th>
                    <th className="py-2 pr-4">Form</th>
                    <th className="py-2 pr-4">Skor</th>
                    <th className="py-2">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {testRows.map((t) => {
                    const mod = t.modules as unknown as { title?: string } | null;
                    return (
                      <tr key={t.id} className="border-b last:border-0">
                        <td className="py-2.5 pr-4 font-medium">
                          {mod?.title ?? "-"}
                        </td>
                        <td className="py-2.5 pr-4 uppercase">{t.type}</td>
                        <td className="py-2.5 pr-4 font-mono">{t.form}</td>
                        <td className="py-2.5 pr-4 font-mono font-bold">
                          {t.status === "submitted" ? `${t.score ?? 0}/100` : "Berjalan"}
                        </td>
                        <td className="py-2.5">
                          <Link
                            href={
                              t.status === "submitted"
                                ? `/app/tes/${t.id}/hasil`
                                : `/app/tes/${t.id}`
                            }
                            className="font-semibold text-[var(--brand-primary)] hover:underline"
                          >
                            {t.status === "submitted" ? "Lihat Hasil" : "Lanjutkan"}
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Riwayat Transaksi XP */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2 text-base font-bold text-[var(--brand-navy)]">
          <Sparkles className="h-5 w-5 text-amber-600" aria-hidden="true" />
          <h2>Riwayat Perolehan XP</h2>
        </div>

        {!xpRows || xpRows.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--text-muted)]">
            Belum ada XP yang diperoleh. Selesaikan materi atau jawab soal misi
            dengan tepat untuk mulai mengumpulkan XP!
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b text-xs uppercase text-[var(--text-muted)]">
                <tr>
                  <th className="py-2 pr-4">Waktu</th>
                  <th className="py-2 pr-4">Sumber Aktivitas</th>
                  <th className="py-2">XP</th>
                </tr>
              </thead>
              <tbody>
                {xpRows.map((x) => (
                  <tr key={x.id} className="border-b last:border-0">
                    <td className="py-2.5 pr-4 text-xs text-[var(--text-muted)]">
                      {fmt.format(new Date(x.created_at))}
                    </td>
                    <td className="py-2.5 pr-4 capitalize">
                      {x.source_type === "question"
                        ? "Jawaban Soal Benar"
                        : x.source_type === "mission"
                        ? "Bonus Ketuntasan Misi"
                        : "Penyelesaian Materi"}
                    </td>
                    <td className="py-2.5 font-mono font-bold text-emerald-700">
                      +{x.xp} XP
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
