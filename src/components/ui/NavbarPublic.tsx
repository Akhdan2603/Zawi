import Link from "next/link";
import { Atom } from "lucide-react";

export function NavbarPublic() {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-[var(--brand-navy)] hover:opacity-90"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brand-navy)] text-white shadow-sm">
            <Atom className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="leading-tight">
            <span className="block text-base font-bold tracking-tight">
              FisikaLab
            </span>
            <span className="block text-[11px] font-medium text-[var(--text-muted)]">
              Usaha &amp; Energi • Fase E
            </span>
          </div>
        </Link>

        <nav
          aria-label="Navigasi utama"
          className="flex items-center gap-2 sm:gap-4"
        >
          <Link
            href="/tentang"
            className="hidden text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--brand-primary)] sm:inline-block"
          >
            Tentang
          </Link>
          <Link
            href="/privasi"
            className="hidden text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--brand-primary)] sm:inline-block"
          >
            Privasi
          </Link>
          <Link
            href="/masuk"
            className="rounded-lg border border-[var(--border-subtle)] bg-white px-3.5 py-2 text-sm font-semibold text-[var(--brand-navy)] hover:bg-[var(--bg-subtle)]"
          >
            Masuk
          </Link>
          <Link
            href="/daftar"
            className="rounded-lg bg-[var(--brand-primary)] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[var(--brand-primary-hover)]"
          >
            Daftar
          </Link>
        </nav>
      </div>
    </header>
  );
}
