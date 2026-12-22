"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  Atom,
  BarChart3,
  BookOpen,
  Compass,
  Download,
  FileQuestion,
  LayoutDashboard,
  LogOut,
  MessageSquareText,
  Users,
} from "lucide-react";

interface TeacherShellProps {
  children: React.ReactNode;
  teacherName: string;
}

const TEACHER_NAV = [
  { href: "/guru", label: "Ringkasan", icon: LayoutDashboard },
  { href: "/guru/modul", label: "Modul & Materi", icon: BookOpen },
  { href: "/guru/soal", label: "Bank Soal", icon: FileQuestion },
  { href: "/guru/indikator", label: "Indikator LS", icon: Compass },
  { href: "/guru/kelas", label: "Kelas & Jadwal", icon: Users },
  { href: "/guru/analitik", label: "Analitik N-Gain", icon: BarChart3 },
  { href: "/guru/chat-topik", label: "Topik Chatbot", icon: MessageSquareText },
  { href: "/guru/ekspor", label: "Ekspor CSV", icon: Download },
];

export function TeacherShell({ children, teacherName }: TeacherShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.push("/masuk");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] lg:flex-row">
      {/* Sidebar Desktop / Topbar Mobile */}
      <aside className="border-b border-[var(--border-subtle)] bg-[var(--brand-navy)] text-white lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-4 py-3.5 lg:border-b lg:border-white/15 lg:px-5 lg:py-4">
          <Link href="/guru" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-400 text-slate-950">
              <Atom className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="leading-tight">
              <span className="block text-sm font-bold">FisikaLab Guru</span>
              <span className="block text-[11px] text-slate-300">
                Pengelola Penelitian
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-white/20 lg:hidden"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Keluar</span>
          </button>
        </div>

        <nav
          aria-label="Navigasi dashboard guru"
          className="flex gap-1 overflow-x-auto px-3 py-2 lg:flex-col lg:p-3"
        >
          {TEACHER_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/guru"
                ? pathname === "/guru"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                  active
                    ? "bg-white text-[var(--brand-navy)]"
                    : "text-slate-200 hover:bg-white/10"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto hidden border-t border-white/15 p-4 lg:block">
          <p className="truncate text-xs font-semibold text-slate-200">
            {teacherName || "Guru Pengelola"}
          </p>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Keluar Akun</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
