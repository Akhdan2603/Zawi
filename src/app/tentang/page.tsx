import Link from "next/link";
import { NavbarPublic } from "@/components/ui/NavbarPublic";
import { FooterPublic } from "@/components/ui/FooterPublic";

export default function TentangPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <NavbarPublic />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
        <article className="rounded-2xl border border-[var(--border-subtle)] bg-white p-6 shadow-sm sm:p-10">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--brand-primary)]">
            Informasi Penelitian Pendidikan Fisika
          </p>
          <h1 className="mt-2 text-2xl font-bold text-[var(--brand-navy)] sm:text-3xl">
            Tentang FisikaLab: Usaha &amp; Energi
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
            Website ini dikembangkan dalam penelitian R&amp;D (model ADDIE)
            untuk melatih literasi sains siswa SMA Kelas X (Fase E, Kurikulum
            Merdeka) pada materi Usaha dan Energi.
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
              <h2 className="text-sm font-bold text-[var(--brand-navy)]">
                Tiga Jenis Akses Siswa
              </h2>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[var(--text-secondary)]">
                <li>
                  <strong>Kelas Eksperimen:</strong> mengikuti pretest, belajar
                  lengkap dengan materi, misi, chatbot Socratic, gamifikasi,
                  lalu posttest.
                </li>
                <li>
                  <strong>Kelas Kontrol:</strong> hanya mengakses pretest dan
                  posttest pada jadwal yang ditetapkan guru.
                </li>
                <li>
                  <strong>Pengguna Umum:</strong> dapat belajar mandiri pada
                  materi, misi, latihan, dan chatbot tanpa masuk data analisis
                  kuasi-eksperimen.
                </li>
              </ul>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
              <h2 className="text-sm font-bold text-[var(--brand-navy)]">
                Asesmen &amp; Soal Paralel
              </h2>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[var(--text-secondary)]">
                <li>Pretest dan posttest per modul memakai Form A dan Form B.</li>
                <li>
                  Posttest otomatis menggunakan form lawan dari pretest tanpa
                  pengulangan.
                </li>
                <li>
                  Peningkatan diukur menggunakan N-Gain ternormalisasi Hake
                  (1998).
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-8 border-t border-[var(--border-subtle)] pt-6">
            <Link
              href="/"
              className="rounded-xl border border-[var(--border-subtle)] bg-white px-4 py-2 text-sm font-semibold text-[var(--brand-navy)] hover:bg-[var(--bg-subtle)]"
            >
              Kembali ke Beranda
            </Link>
          </div>
        </article>
      </main>
      <FooterPublic />
    </div>
  );
}
