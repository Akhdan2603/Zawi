"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Plus } from "lucide-react";

interface IndicatorItem {
  id: string;
  code: string;
  name: string;
  description: string;
  source_reference: string;
}

export default function TeacherIndicatorsPage() {
  const [indicators, setIndicators] = useState<IndicatorItem[]>([]);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [sourceRef, setSourceRef] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/teacher/indicators", { cache: "no-store" });
    const data = await res.json();
    if (res.ok) setIndicators(data.indicators ?? []);
  }

  useEffect(() => {
    let active = true;
    fetch("/api/teacher/indicators", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (active) setIndicators(d.indicators ?? []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    const res = await fetch("/api/teacher/indicators", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code,
        name,
        description,
        source_reference: sourceRef,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data?.error?.message ?? "Gagal menambah indikator.");
      return;
    }
    setCode("");
    setName("");
    setDescription("");
    setSourceRef("");
    setMsg("Indikator berhasil ditambahkan.");
    await load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--brand-navy)]">
          Indikator Literasi Sains
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Kelola indikator kerangka PISA (LS1, LS2, LS3) sesuai validasi
          pembimbing.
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

      <div className="grid gap-4 md:grid-cols-3">
        {indicators.map((ind) => (
          <div
            key={ind.id}
            className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-xs"
          >
            <span className="font-mono text-xs font-bold text-[var(--brand-primary)]">
              {ind.code}
            </span>
            <h2 className="mt-1 text-base font-bold text-[var(--brand-navy)]">
              {ind.name}
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
              {ind.description}
            </p>
            <p className="mt-3 text-[11px] text-[var(--text-muted)]">
              Rujukan: {ind.source_reference || "-"}
            </p>
          </div>
        ))}
      </div>

      <form
        onSubmit={handleAdd}
        className="max-w-xl space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-xs"
      >
        <h2 className="text-base font-bold text-[var(--brand-navy)]">
          Tambah Indikator Baru
        </h2>
        <div className="grid grid-cols-3 gap-2">
          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="Kode (mis. LS4)"
            className="rounded-xl border border-[var(--border-subtle)] px-3 py-2 font-mono text-sm uppercase"
          />
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama indikator"
            className="col-span-2 rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-sm"
          />
        </div>
        <textarea
          rows={2}
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Definisi operasional..."
          className="w-full rounded-xl border border-[var(--border-subtle)] p-2.5 text-sm"
        />
        <input
          type="text"
          value={sourceRef}
          onChange={(e) => setSourceRef(e.target.value)}
          placeholder="Rujukan akademis (mis. OECD PISA 2025)"
          className="w-full rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-sm"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-sm font-semibold text-white"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Tambah Indikator</span>
        </button>
      </form>
    </div>
  );
}
