import Link from "next/link";

export function FooterPublic() {
  return (
    <footer className="border-t border-[var(--border-subtle)] bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-sm text-[var(--text-muted)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>
          FisikaLab: Usaha &amp; Energi (SMA Kelas X, Fase E) • Penelitian
          Literasi Sains.
        </p>
        <div className="flex items-center gap-4">
          <Link
            href="/privasi"
            className="font-medium text-[var(--text-secondary)] hover:text-[var(--brand-primary)]"
          >
            Kebijakan Privasi
          </Link>
          <Link
            href="/tentang"
            className="font-medium text-[var(--text-secondary)] hover:text-[var(--brand-primary)]"
          >
            Tentang Penelitian
          </Link>
        </div>
      </div>
    </footer>
  );
}
