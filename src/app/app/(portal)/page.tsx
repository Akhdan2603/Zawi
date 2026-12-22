import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getStudentModulesSummary } from "@/lib/server/student-data";
import {
  computeLevelFromXp,
  xpThresholdForLevel,
} from "@/lib/domain/gamification";
import {
  ArrowRight,
  Award,
  Bot,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Flame,
  Lock,
  PlayCircle,
  Trophy,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function StudentDashboardPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/masuk");

  const admin = createSupabaseAdminClient();
  const [{ modules }, { data: xpRows }, { data: badgeRows }, { data: windows }] =
    await Promise.all([
      getStudentModulesSummary(ctx),
      admin
        .from("xp_transactions")
        .select("xp")
        .eq("student_id", ctx.userId),
      admin
        .from("student_badges")
        .select("earned_at, badges(code, name, description)")
        .eq("student_id", ctx.userId)
        .order("earned_at", { ascending: false })
        .limit(4),
      ctx.cohortId
        ? admin
            .from("cohort_test_windows")
            .select("module_id, type, opens_at, closes_at, modules(title)")
            .eq("cohort_id", ctx.cohortId)
            .gte("closes_at", new Date().toISOString())
            .order("opens_at", { ascending: true })
        : Promise.resolve({ data: [] }),
    ]);

  const isControl = ctx.accountType === "kontrol";

  if (isControl) {
    return (
      <div className="space-y-6">
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-white p-6 shadow-sm">
          <span className="inline-block rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
            Mode Khusus Tes • {ctx.cohort?.name}
          </span>
          <h1 className="mt-3 text-2xl font-bold text-[var(--brand-navy)]">
            Halo, {ctx.fullName || ctx.anonCode}!
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
            Akun Anda terdaftar di kelas pembanding (kontrol). Pada portal ini
            Anda hanya mengerjakan pretest dan posttest sesuai jadwal yang
            dibuka oleh guru.
          </p>
        </section>

        <section className="grid gap-4 md:grid-cols-2">
          {modules.map((mod) => (
            <div
              key={mod.id}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-xs"
            >
              <div>
                <span className="font-mono text-xs font-bold text-[var(--brand-primary)]">
                  Modul {mod.order_no}
                </span>
                <h2 className="mt-1 text-lg font-bold text-[var(--brand-navy)]">
                  {mod.title}
                </h2>
                <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-800">
                    Pretest:{" "}
                    {mod.pretest_status === "submitted"
                      ? "Selesai"
                      : mod.pretest_status === "in_progress"
                      ? "Sedang Dikerjakan"
                      : "Belum"}
                  </span>
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-800">
                    Posttest:{" "}
                    {mod.posttest_status === "submitted"
                      ? "Selesai"
                      : mod.posttest_status === "in_progress"
                      ? "Sedang Dikerjakan"
                      : "Belum"}
                  </span>
                </div>
              </div>

              <Link
                href={`/app/modul/${mod.id}`}
                className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-primary-hover)]"
              >
                <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                <span>Buka Gerbang Tes</span>
              </Link>
            </div>
          ))}
        </section>
      </div>
    );
  }

  const totalXp = (xpRows ?? []).reduce((s, r) => s + (r.xp ?? 0), 0);
  const level = computeLevelFromXp(totalXp);
  const currentThreshold = xpThresholdForLevel(level);
  const nextThreshold = xpThresholdForLevel(level + 1);
  const levelSpan = Math.max(1, nextThreshold - currentThreshold);
  const levelPct = Math.min(
    100,
    Math.round(((totalXp - currentThreshold) / levelSpan) * 100)
  );

  const totalMissions = modules.reduce((s, m) => s + m.missions_total, 0);
  const doneMissions = modules.reduce((s, m) => s + m.missions_done, 0);

  const continueMod =
    modules.find((m) => m.status === "in_progress") ?? modules[0] ?? null;

  const fmtDate = new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <div className="space-y-6">
      {/* Welcome & Level Card (Wireframe 14.1 PDF) */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-gradient-to-br from-[#0f2547] to-[#1d4ed8] p-6 text-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="font-mono text-xs uppercase tracking-wider text-amber-300">
              {ctx.cohort ? `Kelas ${ctx.cohort.name}` : "Belajar Mandiri"} •{" "}
              {ctx.anonCode}
            </p>
            <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
              Halo, {ctx.fullName || ctx.anonCode}!
            </h1>
          </div>

          <div className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 backdrop-blur">
            <Trophy className="h-7 w-7 text-amber-300" aria-hidden="true" />
            <div>
              <p className="text-xs text-slate-200">Level Saat Ini</p>
              <p className="font-mono text-xl font-extrabold">
                Level {level}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5">
          <div className="mb-1.5 flex flex-wrap justify-between gap-2 text-xs font-semibold text-slate-200">
            <span>
              XP {totalXp} • {levelPct}% menuju Level {level + 1} ({nextThreshold}{" "}
              XP)
            </span>
            <span>
              Misi selesai: {doneMissions}/{totalMissions} • Lencana:{" "}
              {badgeRows?.length ?? 0}
            </span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full rounded-full bg-amber-400 transition-all"
              style={{ width: `${levelPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Continue Learning + Chatbot Quick Action */}
      <section className="grid gap-4 lg:grid-cols-3">
        <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-xs lg:col-span-2">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--brand-primary)]">
              <Flame className="h-4 w-4" aria-hidden="true" />
              <span>Lanjutkan Belajar</span>
            </div>
            {continueMod ? (
              <>
                <h2 className="mt-2 text-lg font-bold text-[var(--brand-navy)]">
                  {continueMod.title}
                </h2>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  {continueMod.lock_reason ||
                    `Progres saat ini ${continueMod.progress_pct}% (${continueMod.materials_done}/${continueMod.materials_total} materi, ${continueMod.missions_done}/${continueMod.missions_total} misi).`}
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm text-[var(--text-muted)]">
                Belum ada modul aktif.
              </p>
            )}
          </div>

          {continueMod && (
            <div className="mt-4">
              <Link
                href={`/app/modul/${continueMod.id}`}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-primary-hover)]"
              >
                <span>Lanjutkan</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-xs">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-700">
              <Bot className="h-4 w-4" aria-hidden="true" />
              <span>Pendamping Fisika</span>
            </div>
            <h2 className="mt-2 text-base font-bold text-[var(--brand-navy)]">
              Butuh Bimbingan Konsep?
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              Tanyakan konsep Usaha &amp; Energi kepada Chatbot Socratic untuk
              mendapatkan pertanyaan pemandu bertahap.
            </p>
          </div>
          <Link
            href="/app/chat"
            className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-2.5 text-sm font-semibold text-[var(--brand-navy)] hover:bg-slate-200"
          >
            <Bot className="h-4 w-4 text-[var(--brand-primary)]" aria-hidden="true" />
            <span>Buka Chatbot</span>
          </Link>
        </div>
      </section>

      {/* 4 Module Cards */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[var(--brand-navy)]">
            Peta Modul Pembelajaran
          </h2>
          <Link
            href="/app/modul"
            className="text-sm font-semibold text-[var(--brand-primary)] hover:underline"
          >
            Lihat semua →
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {modules.map((mod) => (
            <Link
              key={mod.id}
              href={`/app/modul/${mod.id}`}
              className={`flex flex-col justify-between rounded-2xl border bg-white p-4 shadow-xs transition hover:border-[var(--brand-primary)] ${
                mod.status === "locked" ? "opacity-80" : ""
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-[var(--brand-primary)]">
                    M{mod.order_no}
                  </span>
                  {mod.status === "completed" ? (
                    <CheckCircle2
                      className="h-4 w-4 text-emerald-600"
                      aria-hidden="true"
                    />
                  ) : mod.status === "locked" ? (
                    <Lock className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  ) : (
                    <PlayCircle
                      className="h-4 w-4 text-[var(--brand-primary)]"
                      aria-hidden="true"
                    />
                  )}
                </div>
                <h3 className="mt-2 line-clamp-2 text-sm font-bold text-[var(--brand-navy)]">
                  {mod.title}
                </h3>
              </div>

              <div className="mt-4">
                <div className="mb-1 flex justify-between text-[11px] font-semibold text-[var(--text-muted)]">
                  <span>
                    {mod.status === "completed"
                      ? "Selesai"
                      : mod.status === "locked"
                      ? "Terkunci"
                      : "Berjalan"}
                  </span>
                  <span>{mod.progress_pct}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-[var(--brand-primary)]"
                    style={{ width: `${mod.progress_pct}%` }}
                  />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Test Schedule (for cohort students) & Latest Badges */}
      <section className="grid gap-4 md:grid-cols-2">
        {ctx.cohortId && (
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--brand-navy)]">
              <CalendarClock
                className="h-4 w-4 text-[var(--brand-primary)]"
                aria-hidden="true"
              />
              <h2>Jadwal Jendela Tes Kelas</h2>
            </div>

            {!windows || windows.length === 0 ? (
              <p className="mt-3 text-xs text-[var(--text-muted)]">
                Belum ada jendela tes aktif saat ini.
              </p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {windows.slice(0, 4).map((w, i) => {
                  const modObj = w.modules as unknown as { title?: string } | null;
                  return (
                    <li
                      key={`${w.module_id}-${w.type}-${i}`}
                      className="flex items-center justify-between gap-2 rounded-xl bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-bold text-[var(--brand-navy)]">
                          {w.type.toUpperCase()} • {modObj?.title ?? "Modul"}
                        </p>
                        <p className="text-[var(--text-muted)]">
                          {fmtDate.format(new Date(w.opens_at))} –{" "}
                          {fmtDate.format(new Date(w.closes_at))}
                        </p>
                      </div>
                      <Link
                        href={`/app/modul/${w.module_id}`}
                        className="shrink-0 font-semibold text-[var(--brand-primary)] hover:underline"
                      >
                        Lihat
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-[var(--brand-navy)]">
              <Award className="h-4 w-4 text-amber-600" aria-hidden="true" />
              <h2>Lencana Terbaru</h2>
            </div>
            <Link
              href="/app/pencapaian"
              className="text-xs font-semibold text-[var(--brand-primary)] hover:underline"
            >
              Semua lencana →
            </Link>
          </div>

          {!badgeRows || badgeRows.length === 0 ? (
            <p className="mt-3 text-xs text-[var(--text-muted)]">
              Belum ada lencana diraih. Selesaikan misi dan kuasai indikator
              literasi sains dengan sedikit bantuan hint!
            </p>
          ) : (
            <div className="mt-3 space-y-2">
              {badgeRows.map((b, i) => {
                const badgeObj = b.badges as unknown as {
                  name: string;
                  description: string;
                };
                return (
                  <div
                    key={i}
                    className="rounded-xl border border-amber-200 bg-amber-50/60 px-3.5 py-2.5 text-xs"
                  >
                    <p className="font-bold text-amber-950">{badgeObj.name}</p>
                    <p className="text-amber-900">{badgeObj.description}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
