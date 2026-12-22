import Link from "next/link";
import { NavbarPublic } from "@/components/ui/NavbarPublic";
import { FooterPublic } from "@/components/ui/FooterPublic";
import { RESEARCH_CONFIG } from "@/lib/config/research";

export default function PrivasiPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <NavbarPublic />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
        <article className="rounded-2xl border border-[var(--border-subtle)] bg-white p-6 shadow-sm sm:p-10">
          <p className="font-mono text-xs font-semibold text-[var(--brand-primary)]">
            Versi Naskah: {RESEARCH_CONFIG.consent.currentVersion}
          </p>
          <h1 className="mt-2 text-2xl font-bold text-[var(--brand-navy)] sm:text-3xl">
            Kebijakan Privasi &amp; Pelindungan Data Penelitian
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
            Kebijakan ini disusun untuk memenuhi prinsip minimisasi data dan
            ketentuan Pelindungan Data Pribadi (UU No. 27 Tahun 2022) bagi siswa
            SMA yang menggunakan website pembelajaran FisikaLab: Usaha &amp;
            Energi.
          </p>

          <div className="mt-6 space-y-5 text-sm leading-relaxed text-[var(--text-secondary)]">
            <section>
              <h2 className="text-base font-bold text-[var(--brand-navy)]">
                1. Data yang Dikumpulkan
              </h2>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li>
                  Identitas akun: alamat email autentikasi dan nama tampilan yang
                  Anda masukkan saat onboarding.
                </li>
                <li>
                  Kode anonim acak (<code>anon_code</code>) yang dibuat otomatis
                  untuk keperluan analisis dan ekspor penelitian.
                </li>
                <li>
                  Aktivitas pembelajaran: penyelesaian materi, jawaban latihan,
                  misi, skor pretest/posttest, angket pasca-posttest, XP,
                  lencana, dan topik pertanyaan chatbot.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-bold text-[var(--brand-navy)]">
                2. Pemrosesan oleh Layanan AI Pihak Ketiga
              </h2>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li>
                  Pertanyaan ke Chatbot Socratic dikirim ke penyedia utama{" "}
                  <strong>Groq API</strong>.
                </li>
                <li>
                  Sebelum dikirim ke layanan AI, sistem secara otomatis menghapus
                  (<em>scrub</em>) email, nomor telepon, dan pola nama lengkap
                  siswa. Nama asli <strong>tidak pernah</strong> dikirim ke
                  penyedia AI.
                </li>
                <li>
                  Penyedia cadangan (Gemini API) dinonaktifkan secara default.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-base font-bold text-[var(--brand-navy)]">
                3. Akses Guru &amp; Ekspor Penelitian
              </h2>
              <p className="mt-2">
                Guru kelas dapat memantau progres belajar dan skor tes siswa
                untuk keperluan pembelajaran. Berkas ekspor data penelitian (CSV)
                hanya memuat <code>anon_code</code> tanpa nama asli siswa. Guru
                secara default hanya melihat ringkasan topik pertanyaan chatbot,
                bukan percakapan pribadi.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-[var(--brand-navy)]">
                4. Layanan Pihak Ketiga Tersemat
              </h2>
              <p className="mt-2">
                Materi pembelajaran menyematkan video YouTube (mode privasi) dan
                simulasi interaktif PhET Energy Skate Park dari University of
                Colorado Boulder.
              </p>
            </section>
          </div>

          <div className="mt-8 flex flex-wrap gap-3 border-t border-[var(--border-subtle)] pt-6">
            <Link
              href="/daftar"
              className="rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--brand-primary-hover)]"
            >
              Daftar Akun Siswa
            </Link>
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
