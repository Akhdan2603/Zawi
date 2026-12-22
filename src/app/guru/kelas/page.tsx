"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Copy,
  Plus,
  RefreshCw,
} from "lucide-react";

interface CohortItem {
  id: string;
  name: string;
  group_type: "treatment" | "control";
  join_code: string;
  is_active: boolean;
  student_count: number;
  windows: Array<{
    id: string;
    module_id: string;
    type: "pretest" | "posttest";
    opens_at: string;
    closes_at: string;
  }>;
}

interface StudentRow {
  id: string;
  anon_code: string;
  full_name: string;
  xp: number;
  level: number;
  tests_submitted: number;
}

interface ModuleBasic {
  id: string;
  title: string;
  order_no: number;
}

export default function TeacherCohortsPage() {
  const [cohorts, setCohorts] = useState<CohortItem[]>([]);
  const [modules, setModules] = useState<ModuleBasic[]>([]);
  const [selectedCohortId, setSelectedCohortId] = useState("");
  const [students, setStudents] = useState<StudentRow[]>([]);

  const [newName, setNewName] = useState("");
  const [newGroup, setNewGroup] = useState<"treatment" | "control">("treatment");

  // Window editor
  const [winCohortId, setWinCohortId] = useState("");
  const [winModuleId, setWinModuleId] = useState("");
  const [winType, setWinType] = useState<"pretest" | "posttest">("pretest");
  const [winOpens, setWinOpens] = useState("");
  const [winCloses, setWinCloses] = useState("");

  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const loadCohorts = useCallback(async () => {
    const [cRes, mRes] = await Promise.all([
      fetch("/api/teacher/cohorts", { cache: "no-store" }),
      fetch("/api/teacher/modules", { cache: "no-store" }),
    ]);
    const [cData, mData] = await Promise.all([cRes.json(), mRes.json()]);
    if (cRes.ok) {
      const list = (cData.cohorts ?? []) as CohortItem[];
      setCohorts(list);
      if (!selectedCohortId && list[0]?.id) {
        setSelectedCohortId(list[0].id);
        setWinCohortId(list[0].id);
      }
    }
    if (mRes.ok) {
      const mods = (mData.modules ?? []) as ModuleBasic[];
      setModules(mods);
      if (!winModuleId && mods[0]?.id) setWinModuleId(mods[0].id);
    }
  }, [selectedCohortId, winModuleId]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/teacher/cohorts", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/teacher/modules", { cache: "no-store" }).then((r) => r.json()),
    ])
      .then(([cData, mData]) => {
        if (!active) return;
        const list = (cData.cohorts ?? []) as CohortItem[];
        setCohorts(list);
        if (list[0]?.id) {
          setSelectedCohortId((prev) => prev || list[0].id);
          setWinCohortId((prev) => prev || list[0].id);
        }
        const mods = (mData.modules ?? []) as ModuleBasic[];
        setModules(mods);
        if (mods[0]?.id) {
          setWinModuleId((prev) => prev || mods[0].id);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedCohortId) return;
    fetch(`/api/teacher/cohorts/${selectedCohortId}/students`, {
      cache: "no-store",
    })
      .then((r) => r.json())
      .then((d) => setStudents(d.students ?? []))
      .catch(() => setStudents([]));
  }, [selectedCohortId]);

  async function handleCreateCohort(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    const res = await fetch("/api/teacher/cohorts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName, group_type: newGroup }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data?.error?.message ?? "Gagal membuat kelas.");
      return;
    }
    setNewName("");
    setMsg(`Kelas ${data.cohort.name} dibuat (Kode: ${data.cohort.join_code}).`);
    await loadCohorts();
  }

  async function handleRegenerate(id: string) {
    setErr(null);
    setMsg(null);
    const res = await fetch(`/api/teacher/cohorts/${id}/regenerate-code`, {
      method: "POST",
    });
    const data = await res.json();
    if (res.ok) {
      setMsg(`Kode gabung baru: ${data.join_code}`);
      await loadCohorts();
    }
  }

  async function handleSaveWindow(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    if (!winCohortId || !winModuleId || !winOpens || !winCloses) return;

    const res = await fetch(`/api/teacher/cohorts/${winCohortId}/windows`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify([
        {
          module_id: winModuleId,
          type: winType,
          opens_at: new Date(winOpens).toISOString(),
          closes_at: new Date(winCloses).toISOString(),
        },
      ]),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data?.error?.message ?? "Gagal menyimpan jadwal tes.");
      return;
    }
    setMsg("Jendela waktu tes berhasil diperbarui.");
    await loadCohorts();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--brand-navy)]">
          Kelas Penelitian, Kode Gabung &amp; Jendela Tes
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Kelola kelas eksperimen dan kontrol, bagikan kode gabung, dan atur
          jadwal buka-tutup pretest/posttest.
        </p>
      </div>

      {err && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{err}</span>
        </div>
      )}
      {msg && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{msg}</span>
        </div>
      )}

      {/* Cohorts Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {cohorts.map((c) => (
          <div
            key={c.id}
            className={`rounded-2xl border bg-white p-5 shadow-xs ${
              selectedCohortId === c.id
                ? "border-[var(--brand-primary)]"
                : "border-[var(--border-subtle)]"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-[var(--brand-navy)]">
                  {c.name}
                </h2>
                <span className="text-xs font-semibold text-[var(--text-muted)]">
                  {c.group_type === "treatment" ? "Kelas Eksperimen" : "Kelas Kontrol"} •{" "}
                  {c.student_count} siswa
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCohortId(c.id)}
                className="rounded-xl bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--brand-primary)]"
              >
                Lihat Siswa
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-[var(--bg-canvas)] px-3.5 py-2.5">
              <span className="text-xs text-[var(--text-muted)]">Kode Gabung:</span>
              <code className="font-mono text-sm font-bold text-[var(--brand-navy)]">
                {c.join_code}
              </code>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(c.join_code);
                  setMsg(`Kode ${c.join_code} disalin.`);
                }}
                aria-label={`Salin kode ${c.join_code}`}
                className="ml-auto inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-[var(--brand-navy)] shadow-xs"
              >
                <Copy className="h-3 w-3" aria-hidden="true" />
                <span>Salin</span>
              </button>
              <button
                type="button"
                onClick={() => handleRegenerate(c.id)}
                className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-amber-800 shadow-xs"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                <span>Buat Ulang</span>
              </button>
            </div>

            {c.windows.length > 0 && (
              <div className="mt-3 space-y-1 text-[11px] text-[var(--text-muted)]">
                <p className="font-semibold text-[var(--brand-navy)]">
                  Jadwal Jendela Tes:
                </p>
                {c.windows.map((w) => {
                  const mod = modules.find((m) => m.id === w.module_id);
                  return (
                    <p key={w.id}>
                      • {mod?.title ?? "Modul"} ({w.type}):{" "}
                      {new Date(w.opens_at).toLocaleString("id-ID")} s.d.{" "}
                      {new Date(w.closes_at).toLocaleString("id-ID")}
                    </p>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Students Table */}
      {selectedCohortId && (
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-[var(--brand-navy)]">
            Anggota Kelas Terpilih
          </h2>
          {students.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--text-muted)]">
              Belum ada siswa bergabung di kelas ini.
            </p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b text-xs uppercase text-[var(--text-muted)]">
                  <tr>
                    <th className="py-2 pr-4">Kode Anonim</th>
                    <th className="py-2 pr-4">Nama Siswa</th>
                    <th className="py-2 pr-4">Level / XP</th>
                    <th className="py-2 pr-4">Tes Selesai</th>
                    <th className="py-2">Detail</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((s) => (
                    <tr key={s.id} className="border-b last:border-0">
                      <td className="py-2.5 pr-4 font-mono text-xs font-bold">
                        {s.anon_code}
                      </td>
                      <td className="py-2.5 pr-4 font-medium">
                        {s.full_name || "(Belum diisi)"}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-xs">
                        Lv.{s.level} ({s.xp} XP)
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-xs">
                        {s.tests_submitted}
                      </td>
                      <td className="py-2.5">
                        <Link
                          href={`/guru/siswa/${s.id}`}
                          className="text-xs font-semibold text-[var(--brand-primary)] hover:underline"
                        >
                          Pantau →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Forms: Create Cohort & Set Test Window */}
      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleCreateCohort}
          className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-xs"
        >
          <h2 className="text-base font-bold text-[var(--brand-navy)]">
            Buat Kelas Baru
          </h2>
          <input
            type="text"
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nama kelas (mis. X-A Eksperimen)"
            className="w-full rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-sm"
          />
          <select
            value={newGroup}
            onChange={(e) =>
              setNewGroup(e.target.value as "treatment" | "control")
            }
            className="w-full rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-sm"
          >
            <option value="treatment">Eksperimen (Pembelajaran + Chatbot + Tes)</option>
            <option value="control">Kontrol (Mode Khusus Tes Saja)</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-sm font-semibold text-white"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Buat Kelas</span>
          </button>
        </form>

        <form
          onSubmit={handleSaveWindow}
          className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-xs"
        >
          <div className="flex items-center gap-2 text-base font-bold text-[var(--brand-navy)]">
            <CalendarClock
              className="h-4 w-4 text-[var(--brand-primary)]"
              aria-hidden="true"
            />
            <h2>Atur Jendela Waktu Tes</h2>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={winCohortId}
              onChange={(e) => setWinCohortId(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs"
            >
              {cohorts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              value={winModuleId}
              onChange={(e) => setWinModuleId(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs"
            >
              {modules.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
          </div>

          <select
            value={winType}
            onChange={(e) => setWinType(e.target.value as "pretest" | "posttest")}
            className="w-full rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs"
          >
            <option value="pretest">Pretest</option>
            <option value="posttest">Posttest</option>
          </select>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[var(--text-muted)]">
                Dibuka
              </label>
              <input
                type="datetime-local"
                required
                value={winOpens}
                onChange={(e) => setWinOpens(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[var(--text-muted)]">
                Ditutup
              </label>
              <input
                type="datetime-local"
                required
                value={winCloses}
                onChange={(e) => setWinCloses(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>

          <button
            type="submit"
            className="rounded-xl bg-[var(--brand-navy)] px-4 py-2 text-sm font-semibold text-white"
          >
            Simpan Jendela Tes
          </button>
        </form>
      </div>
    </div>
  );
}
