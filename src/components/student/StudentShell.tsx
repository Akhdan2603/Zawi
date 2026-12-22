"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { StudentAccountType } from "@/types/database";
import {
  Atom,
  Award,
  BookOpen,
  Bot,
  Home,
  TrendingUp,
  UserCircle,
} from "lucide-react";

interface StudentShellProps {
  children: React.ReactNode;
  fullName: string;
  anonCode: string;
  accountType: StudentAccountType;
  cohortName: string | null;
}

export function StudentShell({
  children,
  fullName,
  anonCode,
  accountType,
  cohortName,
}: StudentShellProps) {
  const pathname = usePathname();
  const isControl = accountType === "kontrol";

  const navItems = isControl
    ? [
        { href: "/app", label: "Tes Saya", icon: Home },
        { href: "/app/modul", label: "Modul Tes", icon: BookOpen },
        { href: "/app/profil", label: "Profil", icon: UserCircle },
      ]
    : [
        { href: "/app", label: "Beranda", icon: Home },
        { href: "/app/modul", label: "Modul", icon: BookOpen },
        { href: "/app/chat", label: "Chatbot", icon: Bot },
        { href: "/app/progres", label: "Progres", icon: TrendingUp },
        { href: "/app/pencapaian", label: "Lencana", icon: Award },
      ];

  const badgeText =
    accountType === "kontrol"
      ? `Kelas Kontrol (${cohortName ?? "-"})`
      : accountType === "eksperimen"
      ? `Kelas Eksperimen (${cohortName ?? "-"})`
      : "Pengguna Umum";

  return (
    <div className="flex min-h-screen flex-col pb-16 md:pb-0">
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/app"
              className="flex items-center gap-2 text-[var(--brand-navy)]"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--brand-navy)] text-white">
                <Atom className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="font-bold tracking-tight">FisikaLab</span>
            </Link>
            <span className="hidden rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs font-semibold text-[var(--brand-primary)] sm:inline-block">
              {badgeText}
            </span>
          </div>

          <nav aria-label="Navigasi siswa desktop" className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => {
              const active =
                item.href === "/app"
                  ? pathname === "/app"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                    active
                      ? "bg-[var(--bg-subtle)] text-[var(--brand-primary)]"
                      : "text-[var(--text-secondary)] hover:bg-slate-100"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <Link
            href="/app/profil"
            className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-white px-2.5 py-1.5 text-xs font-semibold text-[var(--brand-navy)] hover:bg-[var(--bg-subtle)]"
          >
            <UserCircle className="h-4 w-4 text-[var(--brand-primary)]" aria-hidden="true" />
            <span className="max-w-28 truncate">{fullName || anonCode}</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
        {children}
      </main>

      {/* Mobile bottom navigation bar (360px first - Section 14.8 PDF) */}
      <nav
        aria-label="Navigasi siswa mobile"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[var(--border-subtle)] bg-white py-1.5 md:hidden"
      >
        {navItems.slice(0, 4).map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/app"
              ? pathname === "/app"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex min-w-16 flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[11px] font-semibold ${
                active ? "text-[var(--brand-primary)]" : "text-[var(--text-muted)]"
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
