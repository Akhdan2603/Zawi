"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { AlertCircle, CheckCircle2, Loader2, Lock, Mail } from "lucide-react";

interface AuthFormProps {
  mode: "login" | "register";
  nextPath?: string;
}

export function AuthForm({ mode, nextPath = "/app" }: AuthFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showForgot, setShowForgot] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  async function handleGoogleAuth() {
    setErrorMsg(null);
    setSuccessMsg(null);
    setGoogleLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
        nextPath
      )}`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });
      if (error) {
        setErrorMsg("Gagal memulai login Google. Silakan coba lagi.");
        setGoogleLoading(false);
      }
    } catch {
      setErrorMsg("Konfigurasi autentikasi belum tersedia di server.");
      setGoogleLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      const supabase = createSupabaseBrowserClient();

      if (showForgot) {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/auth/callback?next=/app/profil`,
        });
        if (error) {
          setErrorMsg(error.message);
        } else {
          setSuccessMsg(
            "Tautan pengaturan ulang kata sandi telah dikirim ke email Anda jika akun terdaftar."
          );
        }
        setLoading(false);
        return;
      }

      if (mode === "register") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/app/onboarding`,
          },
        });
        if (error) {
          setErrorMsg(error.message);
          setLoading(false);
          return;
        }
        if (data.session) {
          router.push("/app/onboarding");
          router.refresh();
          return;
        }
        setSuccessMsg(
          "Pendaftaran berhasil. Silakan periksa kotak masuk email Anda untuk verifikasi sebelum masuk."
        );
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          setErrorMsg("Email atau kata sandi tidak sesuai.");
          setLoading(false);
          return;
        }

        if (data.user) {
          const meRes = await fetch("/api/me", { cache: "no-store" });
          if (meRes.ok) {
            const me = await meRes.json();
            if (me.role === "teacher") {
              router.push("/guru");
            } else if (!me.consent_at) {
              router.push("/app/onboarding");
            } else {
              router.push(nextPath.startsWith("/") ? nextPath : "/app");
            }
            router.refresh();
            return;
          }
          router.push("/app");
          router.refresh();
        }
      }
    } catch {
      setErrorMsg("Terjadi kesalahan koneksi atau konfigurasi server.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-white p-6 shadow-sm sm:p-8">
      <div className="mb-6">
        <span className="inline-block rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-xs font-semibold text-[var(--brand-primary)]">
          {mode === "register" ? "Registrasi Mandiri Siswa" : "Masuk Akun"}
        </span>
        <h1 className="mt-3 text-2xl font-bold text-[var(--brand-navy)]">
          {showForgot
            ? "Atur Ulang Kata Sandi"
            : mode === "register"
            ? "Buat Akun FisikaLab"
            : "Masuk ke FisikaLab"}
        </h1>
        <p className="mt-1.5 text-sm text-[var(--text-muted)]">
          {mode === "register"
            ? "Akun baru otomatis berperan sebagai siswa. Akun guru ditetapkan oleh pengelola."
            : "Gunakan akun Google atau email sekolah/pribadi yang sudah terdaftar."}
        </p>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          className="mb-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-900"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      )}

      {!showForgot && (
        <>
          <button
            type="button"
            onClick={handleGoogleAuth}
            disabled={googleLoading || loading}
            className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-white px-4 py-2.5 text-sm font-semibold text-[var(--brand-navy)] transition hover:bg-[var(--bg-subtle)] disabled:opacity-60"
          >
            {googleLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.3 0 6.08-1.09 8.11-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.23 1.18-3.26 0-6.02-2.2-7-5.16H1.01v3.14C3.05 21.2 7.21 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5 14.01c-.25-.74-.39-1.54-.39-2.36s.14-1.62.39-2.36V6.15H1.01C.37 7.43 0 8.87 0 10.65s.37 3.22 1.01 4.5l3.99-3.14z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.79 0 3.41.62 4.68 1.82l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.8 1.01 6.85l3.99 3.14c.98-2.96 3.74-5.24 7-5.24z"
                />
              </svg>
            )}
            <span>Lanjut dengan Google</span>
          </button>

          <div className="my-5 flex items-center gap-3 text-xs font-medium text-[var(--text-muted)]">
            <div className="h-px flex-1 bg-[var(--border-subtle)]" />
            <span>atau dengan email</span>
            <div className="h-px flex-1 bg-[var(--border-subtle)]" />
          </div>
        </>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="email"
            className="mb-1.5 block text-sm font-semibold text-[var(--brand-navy)]"
          >
            Email
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@contoh.sch.id"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-white py-2.5 pl-10 pr-3 text-sm text-[var(--text-primary)] focus:border-[var(--brand-primary)]"
            />
          </div>
        </div>

        {!showForgot && (
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="password"
                className="block text-sm font-semibold text-[var(--brand-navy)]"
              >
                Kata Sandi
              </label>
              {mode === "login" && (
                <button
                  type="button"
                  onClick={() => {
                    setShowForgot(true);
                    setErrorMsg(null);
                    setSuccessMsg(null);
                  }}
                  className="text-xs font-semibold text-[var(--brand-primary)] hover:underline"
                >
                  Lupa kata sandi?
                </button>
              )}
            </div>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
                aria-hidden="true"
              />
              <input
                id="password"
                type="password"
                required
                minLength={8}
                autoComplete={
                  mode === "register" ? "new-password" : "current-password"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 8 karakter"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-white py-2.5 pl-10 pr-3 text-sm text-[var(--text-primary)] focus:border-[var(--brand-primary)]"
              />
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={loading || googleLoading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--brand-primary-hover)] disabled:opacity-60"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          <span>
            {showForgot
              ? "Kirim Tautan Reset"
              : mode === "register"
              ? "Daftar Akun Siswa"
              : "Masuk"}
          </span>
        </button>

        {showForgot && (
          <button
            type="button"
            onClick={() => {
              setShowForgot(false);
              setErrorMsg(null);
              setSuccessMsg(null);
            }}
            className="w-full text-center text-sm font-semibold text-[var(--brand-primary)] hover:underline"
          >
            Kembali ke halaman masuk
          </button>
        )}
      </form>

      <div className="mt-6 border-t border-[var(--border-subtle)] pt-4 text-center text-xs text-[var(--text-muted)]">
        <p>
          {mode === "register" ? (
            <>
              Sudah punya akun?{" "}
              <Link
                href="/masuk"
                className="font-semibold text-[var(--brand-primary)] hover:underline"
              >
                Masuk di sini
              </Link>
            </>
          ) : (
            <>
              Belum punya akun?{" "}
              <Link
                href="/daftar"
                className="font-semibold text-[var(--brand-primary)] hover:underline"
              >
                Daftar sebagai siswa
              </Link>
            </>
          )}
        </p>
        <p className="mt-2">
          Dengan masuk atau mendaftar, Anda memahami{" "}
          <Link
            href="/privasi"
            className="font-semibold text-[var(--text-secondary)] underline"
          >
            Kebijakan Privasi Penelitian
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
