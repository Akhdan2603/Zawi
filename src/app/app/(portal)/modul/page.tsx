import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/session";
import { getStudentModulesSummary } from "@/lib/server/student-data";
import { CheckCircle2, ChevronRight, Lock, PlayCircle } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ModulListPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/masuk");

  const { modules } = await getStudentModulesSummary(ctx);
  const isControl = ctx.accountType === "kontrol";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--brand-navy)]">
          {isControl ? "Daftar Modul Tes Penelitian" : "Daftar Modul Pembelajaran"}
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          {isControl
            ? "Akun kelas kontrol mengakses pretest dan posttest per modul sesuai jadwal guru."
            : "Pelajari materi, kerjakan misi literasi sains, dan selesaikan asesmen secara berurutan."}
        </p>
      </div>

      {modules.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-white p-8 text-center text-sm text-[var(--text-muted)]">
          Belum ada modul yang diterbitkan oleh guru.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {modules.map((mod) => {
            const isLocked = mod.status === "locked";
            const isDone = mod.status === "completed";

            return (
              <div
                key={mod.id}
                className={`flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-sm transition ${
                  isLocked
                    ? "border-slate-200 bg-slate-50/70 opacity-90"
                    : "border-[var(--border-subtle)] hover:border-[var(--brand-primary)]/50"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-lg bg-[var(--brand-navy)] px-2.5 py-1 font-mono text-xs font-bold text-white">
                      Modul {mod.order_no}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                        isDone
                          ? "bg-emerald-50 text-emerald-800"
                          : isLocked
                          ? "bg-slate-200 text-slate-700"
                          : "bg-blue-50 text-blue-800"
                      }`}
                    >
                      {isDone ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Selesai</span>
                        </>
                      ) : isLocked ? (
                        <>
                          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Terkunci</span>
                        </>
                      ) : (
                        <>
                          <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Berjalan</span>
                        </>
                      )}
                    </span>
                  </div>

                  <h2 className="mt-3 text-lg font-bold text-[var(--brand-navy)]">
                    {mod.title}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {mod.learning_objective}
                  </p>
                </div>

                <div className="mt-5 space-y-3">
                  <div>
                    <div className="mb-1 flex justify-between text-xs font-semibold text-[var(--text-muted)]">
                      <span>Progres</span>
                      <span>{mod.progress_pct}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-[var(--brand-primary)] transition-all"
                        style={{ width: `${mod.progress_pct}%` }}
                      />
                    </div>
                  </div>

                  {mod.lock_reason && (
                    <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
                      {mod.lock_reason}
                    </p>
                  )}

                  <Link
                    href={`/app/modul/${mod.id}`}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-primary-hover)]"
                  >
                    <span>{isControl ? "Buka Gerbang Tes" : "Buka Detail Modul"}</span>
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
