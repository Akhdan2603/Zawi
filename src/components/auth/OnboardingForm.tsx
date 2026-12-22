"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, KeyRound, Loader2, ShieldCheck, User } from "lucide-react";
import { RESEARCH_CONFIG } from "@/lib/config/research";

interface OnboardingFormProps {
  initialName: string;
  anonCode: string;
  hasCohort: boolean;
  consentVersion: string;
}

export function OnboardingForm({
  initialName,
  anonCode,
  hasCohort,
  consentVersion,
}: OnboardingFormProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState(initialName);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      const completeRes = await fetch("/api/profile/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName.trim(),
          consent_accepted: consentAccepted,
          consent_version:
            consentVersion || RESEARCH_CONFIG.consent.currentVersion,
        }),
      });

      const completeData = await completeRes.json();
      if (!completeRes.ok) {
        setErrorMsg(
          completeData?.error?.message ?? "Gagal menyimpan data persetujuan."
        );
        setLoading(false);
        return;
      }

      const cleanedCode = joinCode.trim().toUpperCase();
      if (cleanedCode.length > 0 && !hasCohort) {
        const joinRes = await fetch("/api/cohorts/join", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ join_code: cleanedCode }),
        });
        const joinData = await joinRes.json();
        if (!joinRes.ok) {
          setErrorMsg(
            joinData?.error?.message ??
              "Kode kelas tidak valid. Periksa kembali atau kosongkan bila belajar sebagai pengguna umum."
          );
          setLoading(false);
          return;
        }
      }

      router.push("/app");
      router.refresh();
    } catch {
      setErrorMsg("Terjadi kesalahan jaringan. Silakan coba lagi.");
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-xl rounded-2xl border border-[var(--border-subtle)] bg-white p-6 shadow-sm sm:p-8"
    >
      <div className="mb-6">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-xs font-semibold text-[var(--brand-primary)]">
            Langkah Awal Siswa
          </span>
          <span className="font-mono text-xs text-[var(--text-muted)]">
            Kode Anonim: {anonCode}
          </span>
        </div>
        <h1 className="mt-3 text-2xl font-bold text-[var(--brand-navy)]">
          Lengkapi Profil &amp; Persetujuan Data
        </h1>
        <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
          Data pembelajaran Anda akan dianalisis dengan kode anonim untuk
          keperluan penelitian literasi sains Fisika.
        </p>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="space-y-5">
        <div>
          <label
            htmlFor="full_name"
            className="mb-1.5 block text-sm font-semibold text-[var(--brand-navy)]"
          >
            Nama Lengkap
          </label>
          <div className="relative">
            <User
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              id="full_name"
              type="text"
              required
              minLength={2}
              maxLength={100}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Contoh: Rani Kusuma"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-white py-2.5 pl-10 pr-3 text-sm text-[var(--text-primary)]"
            />
          </div>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Nama asli hanya tampil untuk Anda dan guru kelas, dan{" "}
            <strong>tidak pernah</strong> dikirim ke layanan AI maupun berkas
            ekspor penelitian.
          </p>
        </div>

        {!hasCohort && (
          <div>
            <label
              htmlFor="join_code"
              className="mb-1.5 block text-sm font-semibold text-[var(--brand-navy)]"
            >
              Kode Kelas (Opsional untuk Pengguna Umum)
            </label>
            <div className="relative">
              <KeyRound
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
                aria-hidden="true"
              />
              <input
                id="join_code"
                type="text"
                maxLength={12}
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="Contoh: XA2026AB"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-white py-2.5 pl-10 pr-3 font-mono text-sm uppercase tracking-wider text-[var(--text-primary)]"
              />
            </div>
            <p className="mt-1 text-xs text-amber-800">
              Perhatian: Kode kelas hanya dapat dimasukkan{" "}
              <strong>satu kali</strong> dan tidak dapat diubah sendiri oleh
              siswa. Kosongkan jika Anda belajar mandiri sebagai pengguna umum.
            </p>
          </div>
        )}

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
          <div className="flex items-start gap-2.5">
            <ShieldCheck
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--brand-primary)]"
              aria-hidden="true"
            />
            <div className="text-xs leading-relaxed text-[var(--text-secondary)]">
              <p className="font-semibold text-[var(--brand-navy)]">
                Ringkasan Persetujuan Penggunaan Data ({consentVersion})
              </p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4">
                <li>
                  Sistem menyimpan progres materi, jawaban latihan/misi/tes, XP,
                  dan log topik chatbot.
                </li>
                <li>
                  Guru dapat melihat progres kelas dan mengekspor data penelitian
                  menggunakan kode anonim (<code>{anonCode}</code>) tanpa nama
                  asli.
                </li>
                <li>
                  Pertanyaan ke Chatbot AI diproses melalui penyedia Groq API
                  setelah data pribadi disaring (scrub). Penyedia cadangan
                  (Gemini) dinonaktifkan secara default.
                </li>
              </ul>
              <Link
                href="/privasi"
                target="_blank"
                className="mt-2 inline-block font-semibold text-[var(--brand-primary)] underline"
              >
                Baca naskah kebijakan privasi lengkap
              </Link>
            </div>
          </div>

          <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-lg bg-white p-3 text-sm text-[var(--text-primary)]">
            <input
              type="checkbox"
              required
              checked={consentAccepted}
              onChange={(e) => setConsentAccepted(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-slate-300 text-[var(--brand-primary)]"
            />
            <span>
              Saya memahami ringkasan di atas dan menyetujui penggunaan data
              pembelajaran saya secara anonim untuk keperluan pembelajaran dan
              penelitian.
            </span>
          </label>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[var(--brand-primary-hover)] disabled:opacity-60"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          <span>Simpan &amp; Masuk Dashboard</span>
        </button>
      </div>
    </form>
  );
}
