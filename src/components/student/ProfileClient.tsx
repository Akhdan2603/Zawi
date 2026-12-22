"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { AlertCircle, CheckCircle2, Loader2, LogOut, Save } from "lucide-react";

interface ProfileClientProps {
  initialName: string;
  email: string | null;
  anonCode: string;
  cohortName: string | null;
  accountType: string;
  consentVersion: string | null;
  consentAt: string | null;
}

export function ProfileClient({
  initialName,
  email,
  anonCode,
  cohortName,
  accountType,
  consentVersion,
  consentAt,
}: ProfileClientProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState(initialName);
  const [joinCode, setJoinCode] = useState("");
  const [saving, setSaving] = useState(false);
  const [joining, setJoining] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function handleSaveName(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    setErr(null);

    try {
      const res = await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name: fullName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data?.error?.message ?? "Gagal menyimpan nama.");
      } else {
        setMsg("Nama tampilan berhasil diperbarui.");
        router.refresh();
      }
    } catch {
      setErr("Kesalahan jaringan.");
    } finally {
      setSaving(false);
    }
  }

  async function handleJoinCohort(e: React.FormEvent) {
    e.preventDefault();
    setJoining(true);
    setMsg(null);
    setErr(null);

    try {
      const res = await fetch("/api/cohorts/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ join_code: joinCode.trim().toUpperCase() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data?.error?.message ?? "Gagal bergabung ke kelas.");
      } else {
        setMsg(`Berhasil bergabung ke kelas ${data.cohort.name}.`);
        router.refresh();
      }
    } catch {
      setErr("Kesalahan jaringan.");
    } finally {
      setJoining(false);
    }
  }

  async function handleSignOut() {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.push("/masuk");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold text-[var(--brand-navy)]">
        Profil &amp; Pengaturan Akun
      </h1>

      {err && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{err}</span>
        </div>
      )}

      {msg && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-900"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{msg}</span>
        </div>
      )}

      <form
        onSubmit={handleSaveName}
        className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-white p-6 shadow-xs"
      >
        <div>
          <label
            htmlFor="profile_full_name"
            className="mb-1.5 block text-sm font-semibold text-[var(--brand-navy)]"
          >
            Nama Lengkap
          </label>
          <input
            id="profile_full_name"
            type="text"
            required
            minLength={2}
            maxLength={100}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] px-3.5 py-2.5 text-sm"
          />
        </div>

        <div className="grid gap-3 text-xs sm:grid-cols-2">
          <div className="rounded-xl bg-[var(--bg-canvas)] p-3">
            <p className="text-[var(--text-muted)]">Email</p>
            <p className="mt-0.5 font-semibold text-[var(--brand-navy)]">
              {email ?? "-"}
            </p>
          </div>
          <div className="rounded-xl bg-[var(--bg-canvas)] p-3">
            <p className="text-[var(--text-muted)]">Kode Anonim</p>
            <p className="mt-0.5 font-mono font-bold text-[var(--brand-primary)]">
              {anonCode}
            </p>
          </div>
          <div className="rounded-xl bg-[var(--bg-canvas)] p-3">
            <p className="text-[var(--text-muted)]">Kelas &amp; Kelompok</p>
            <p className="mt-0.5 font-semibold capitalize text-[var(--brand-navy)]">
              {cohortName ? `${cohortName} (${accountType})` : "Pengguna Umum"}
            </p>
          </div>
          <div className="rounded-xl bg-[var(--bg-canvas)] p-3">
            <p className="text-[var(--text-muted)]">Persetujuan Data</p>
            <p className="mt-0.5 font-mono text-[var(--brand-navy)]">
              {consentVersion ?? "-"}{" "}
              {consentAt ? `(${new Date(consentAt).toLocaleDateString("id-ID")})` : ""}
            </p>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--brand-primary-hover)] disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          <span>Simpan Nama</span>
        </button>
      </form>

      {!cohortName && (
        <form
          onSubmit={handleJoinCohort}
          className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-white p-6 shadow-xs"
        >
          <h2 className="text-base font-bold text-[var(--brand-navy)]">
            Gabung ke Kelas Penelitian
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Jika Anda memiliki kode kelas dari guru, masukkan di sini. Kode
            kelas hanya dapat digunakan satu kali dan tidak bisa diubah sendiri.
          </p>
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              required
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="Masukkan kode kelas"
              className="w-48 rounded-xl border border-[var(--border-subtle)] px-3.5 py-2 font-mono text-sm uppercase"
            />
            <button
              type="submit"
              disabled={joining}
              className="rounded-xl bg-[var(--brand-navy)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {joining ? "Memproses..." : "Gabung Kelas"}
            </button>
          </div>
        </form>
      )}

      <div className="rounded-2xl border border-rose-200 bg-white p-6 shadow-xs">
        <button
          type="button"
          onClick={handleSignOut}
          className="inline-flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-800 hover:bg-rose-100"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Keluar dari Akun</span>
        </button>
      </div>
    </div>
  );
}
