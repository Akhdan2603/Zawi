import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { RESEARCH_CSV_HEADERS } from "@/lib/domain/csv-export";
import { Download, ShieldCheck } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function TeacherExportPage() {
  const admin = createSupabaseAdminClient();
  const [{ data: cohorts }, { data: modules }] = await Promise.all([
    admin.from("cohorts").select("id, name, group_type").order("name"),
    admin.from("modules").select("id, title, order_no").order("order_no"),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--brand-navy)]">
          Ekspor Data Penelitian (CSV Anonim)
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Unduh dataset pretest, posttest, N-Gain, skor per indikator, XP,
          angket kontaminasi, dan jumlah pesan chat untuk diolah pada skripsi
          (SPSS/R/Excel).
        </p>
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-sm text-emerald-950">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
        <div>
          <p className="font-bold">Jaminan Anonimitas Ekspor</p>
          <p className="mt-0.5 text-xs">
            Seluruh berkas ekspor hanya menggunakan <code>anon_code</code>,
            tidak menyertakan nama asli siswa (<code>full_name</code>), email,
            maupun pengguna umum yang tidak tergabung dalam kelas penelitian.
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-white p-6 shadow-xs">
        <h2 className="text-base font-bold text-[var(--brand-navy)]">
          Unduh Semua Data Penelitian
        </h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <a
            href="/api/teacher/export.csv"
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--brand-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-primary-hover)]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Unduh CSV Lengkap (Semua Kelas &amp; Modul)</span>
          </a>
        </div>

        {(cohorts?.length ?? 0) > 0 && (
          <div className="mt-6">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Unduh per Kelas
            </h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {(cohorts ?? []).map((c) => (
                <a
                  key={c.id}
                  href={`/api/teacher/export.csv?cohort_id=${c.id}`}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-semibold text-[var(--brand-navy)] hover:bg-[var(--bg-subtle)]"
                >
                  {c.name} ({c.group_type})
                </a>
              ))}
            </div>
          </div>
        )}

        {(modules?.length ?? 0) > 0 && (
          <div className="mt-6">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Unduh per Modul
            </h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {(modules ?? []).map((m) => (
                <a
                  key={m.id}
                  href={`/api/teacher/export.csv?module_id=${m.id}`}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-semibold text-[var(--brand-navy)] hover:bg-[var(--bg-subtle)]"
                >
                  {m.title}
                </a>
              ))}
            </div>
          </div>
        )}

        <div className="mt-6 border-t border-slate-100 pt-4">
          <p className="text-xs font-bold text-[var(--brand-navy)]">
            Kolom Standar Ekspor (Tabel 39 PDF):
          </p>
          <p className="mt-1 font-mono text-[11px] leading-relaxed text-[var(--text-muted)]">
            {RESEARCH_CSV_HEADERS.join(", ")}
          </p>
        </div>
      </div>
    </div>
  );
}
