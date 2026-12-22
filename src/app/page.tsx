import Link from "next/link";
import { NavbarPublic } from "@/components/ui/NavbarPublic";
import { FooterPublic } from "@/components/ui/FooterPublic";
import {
  ArrowRight,
  Bot,
  Compass,
  FlaskConical,
  Gamepad2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

const MODULES_PREVIEW = [
  {
    code: "M1",
    title: "Usaha oleh Gaya",
    desc: "Memahami usaha searah, penguraian gaya bersudut (cos θ), serta usaha positif, negatif, dan nol.",
  },
  {
    code: "M2",
    title: "Teorema Usaha-Energi",
    desc: "Menghubungkan gaya total, grafik F-s, energi kinetik (½mv²), dan usaha gaya konservatif.",
  },
  {
    code: "M3",
    title: "Kekekalan Energi Mekanik",
    desc: "Menganalisis lintasan licin dan berhambatan/gesek melalui simulasi PhET Energy Skate Park.",
  },
  {
    code: "M4",
    title: "Soal Kontekstual & Efisiensi",
    desc: "Memilih persamaan yang tepat dan mengevaluasi klaim efisiensi energi (η) berbasis bukti.",
  },
];

const INDICATORS_PREVIEW = [
  {
    code: "LS1",
    title: "Menjelaskan Fenomena Secara Ilmiah",
    desc: "Menerapkan konsep usaha dan energi untuk menjelaskan kejadian fisis nyata.",
  },
  {
    code: "LS2",
    title: "Menafsirkan Data & Bukti",
    desc: "Membaca tabel, grafik F-s, serta diagram energi dari simulasi untuk menarik kesimpulan.",
  },
  {
    code: "LS3",
    title: "Mengevaluasi Penyelidikan & Klaim",
    desc: "Menentukan variabel kontrol percobaan dan menilai klaim iklan efisiensi berdasarkan bukti.",
  },
];

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <NavbarPublic />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-[var(--border-subtle)] bg-gradient-to-br from-[#0f2547] via-[#143466] to-[#1d4ed8] text-white">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1 text-xs font-semibold tracking-wide text-amber-200">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Fisika SMA Kelas X • Kurikulum Merdeka (Fase E)
              </span>
              <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
                Kuasai Konsep{" "}
                <span className="text-amber-300">Usaha &amp; Energi</span> Lewat
                Misi STEM dan Chatbot Socratic
              </h1>
              <p className="mt-4 text-base leading-relaxed text-slate-200 sm:text-lg">
                Belajar bertahap dengan simulasi interaktif PhET, tantangan
                kontekstual literasi sains, petunjuk berjenjang, dan asisten AI
                yang membimbing cara berpikirmu—bukan sekadar memberi jawaban
                instan.
              </p>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/daftar"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-6 py-3 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-amber-300"
                >
                  <span>Mulai Belajar Gratis</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/masuk"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
                >
                  <span>Sudah Punya Akun? Masuk</span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Three Core Advantages */}
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="grid gap-5 md:grid-cols-3">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-white p-6 shadow-sm">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[var(--brand-primary)]">
                <Gamepad2 className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-[var(--brand-navy)]">
                Misi STEM &amp; Gamifikasi Penguasaan
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                Selesaikan skenario nyata seperti koper beroda, jarak henti
                kendaraan, roller coaster, dan efisiensi pembangkit untuk meraih
                XP, naik level, dan membuka lencana penguasaan.
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-white p-6 shadow-sm">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <Bot className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-[var(--brand-navy)]">
                Chatbot AI Pendamping Socratic
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                Dilengkapi 4 lapis bantuan: petunjuk tertulis L1–L3, umpan balik
                miskonsepsi, dan chatbot Socratic yang memandu langkah demi
                langkah dengan bahasa Indonesia sederhana.
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-white p-6 shadow-sm">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <FlaskConical className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-[var(--brand-navy)]">
                Simulasi PhET &amp; Rumus Jelas
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                Materi ringkas bertahap dengan notasi matematis KaTeX, video
                pembelajaran, dan simulasi PhET Energy Skate Park yang ringan
                di ponsel.
              </p>
            </div>
          </div>
        </section>

        {/* 4 Modules */}
        <section className="border-y border-[var(--border-subtle)] bg-white py-12 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--brand-primary)]">
                Alur Pembelajaran 4 Modul
              </p>
              <h2 className="mt-1.5 text-2xl font-bold text-[var(--brand-navy)]">
                Peta Materi Usaha &amp; Energi
              </h2>
            </div>

            <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {MODULES_PREVIEW.map((mod) => (
                <div
                  key={mod.code}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5"
                >
                  <span className="inline-block rounded-lg bg-[var(--brand-navy)] px-2.5 py-1 font-mono text-xs font-bold text-white">
                    {mod.code}
                  </span>
                  <h3 className="mt-3 text-base font-bold text-[var(--brand-navy)]">
                    {mod.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {mod.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Science Literacy Indicators */}
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--brand-primary)]">
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>Kerangka Literasi Sains PISA</span>
              </div>
              <h2 className="mt-2 text-2xl font-bold text-[var(--brand-navy)]">
                Melatih Penalaran Ilmiah, Bukan Sekadar Menghafal Rumus
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                Setiap misi dan soal ditautkan ke indikator literasi sains agar
                perkembangan kemampuanmu terukur secara objektif.
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-sm lg:max-w-sm">
              <div className="flex items-start gap-3">
                <ShieldCheck
                  className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
                  aria-hidden="true"
                />
                <div className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  <p className="font-bold text-[var(--brand-navy)]">
                    Privasi &amp; Etika Penelitian Terjaga
                  </p>
                  <p className="mt-1">
                    Data siswa dianonimkan menggunakan kode acak. Nama asli
                    tidak pernah dikirim ke penyedia AI maupun berkas ekspor.
                  </p>
                  <Link
                    href="/privasi"
                    className="mt-2 inline-block font-semibold text-[var(--brand-primary)] underline"
                  >
                    Pelajari Kebijakan Privasi
                  </Link>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-7 grid gap-4 md:grid-cols-3">
            {INDICATORS_PREVIEW.map((ind) => (
              <div
                key={ind.code}
                className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5"
              >
                <span className="font-mono text-xs font-bold text-[var(--brand-primary)]">
                  {ind.code}
                </span>
                <h3 className="mt-1.5 text-base font-bold text-[var(--brand-navy)]">
                  {ind.title}
                </h3>
                <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                  {ind.desc}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <FooterPublic />
    </div>
  );
}
