"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Link2,
  Loader2,
  Lock,
  Plus,
} from "lucide-react";

interface QuestionRow {
  id: string;
  module_id: string;
  indicator_id: string;
  purpose: "test" | "practice" | "mission";
  form: "A" | "B" | null;
  pair_key: string | null;
  is_paired: boolean | null;
  stem: string;
  answer_type: "mcq" | "numeric";
  numeric_answer: number | null;
  explanation: string;
  base_xp: number;
  is_locked: boolean;
  modules?: { title: string; order_no: number };
  science_indicators?: { code: string; name: string };
}

interface ModuleBasic {
  id: string;
  title: string;
}

interface IndicatorBasic {
  id: string;
  code: string;
  name: string;
}

export default function TeacherQuestionsPage() {
  const [questions, setQuestions] = useState<QuestionRow[]>([]);
  const [modules, setModules] = useState<ModuleBasic[]>([]);
  const [indicators, setIndicators] = useState<IndicatorBasic[]>([]);
  const [filterModule, setFilterModule] = useState("");
  const [filterPurpose, setFilterPurpose] = useState("");
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // Pair selection
  const [pairA, setPairA] = useState("");
  const [pairB, setPairB] = useState("");

  // New question form
  const [qModule, setQModule] = useState("");
  const [qInd, setQInd] = useState("");
  const [qPurpose, setQPurpose] = useState<"test" | "practice" | "mission">("test");
  const [qForm, setQForm] = useState<"A" | "B">("A");
  const [qType, setQType] = useState<"mcq" | "numeric">("mcq");
  const [qStem, setQStem] = useState("");
  const [qNumAns, setQNumAns] = useState("");
  const [qNumTol, setQNumTol] = useState("0.5");
  const [qExp, setQExp] = useState("");
  const [optA, setOptA] = useState("");
  const [optB, setOptB] = useState("");
  const [optC, setOptC] = useState("");
  const [optD, setOptD] = useState("");
  const [correctLabel, setCorrectLabel] = useState<"A" | "B" | "C" | "D">("A");

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (filterModule) qs.set("module_id", filterModule);
      if (filterPurpose) qs.set("purpose", filterPurpose);

      const [qRes, mRes, iRes] = await Promise.all([
        fetch(`/api/teacher/questions?${qs.toString()}`, { cache: "no-store" }),
        fetch("/api/teacher/modules", { cache: "no-store" }),
        fetch("/api/teacher/indicators", { cache: "no-store" }),
      ]);
      const [qData, mData, iData] = await Promise.all([
        qRes.json(),
        mRes.json(),
        iRes.json(),
      ]);

      if (qRes.ok) setQuestions(qData.questions ?? []);
      if (mRes.ok) {
        setModules(mData.modules ?? []);
        if (!qModule && mData.modules?.[0]?.id) setQModule(mData.modules[0].id);
      }
      if (iRes.ok) {
        setIndicators(iData.indicators ?? []);
        if (!qInd && iData.indicators?.[0]?.id) setQInd(iData.indicators[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, [filterModule, filterPurpose, qInd, qModule]);

  useEffect(() => {
    let active = true;
    const qs = new URLSearchParams();
    if (filterModule) qs.set("module_id", filterModule);
    if (filterPurpose) qs.set("purpose", filterPurpose);

    Promise.all([
      fetch(`/api/teacher/questions?${qs.toString()}`, { cache: "no-store" }),
      fetch("/api/teacher/modules", { cache: "no-store" }),
      fetch("/api/teacher/indicators", { cache: "no-store" }),
    ])
      .then(async ([qRes, mRes, iRes]) => {
        if (!active) return;
        const [qData, mData, iData] = await Promise.all([
          qRes.json(),
          mRes.json(),
          iRes.json(),
        ]);
        if (!active) return;
        if (qRes.ok) setQuestions(qData.questions ?? []);
        if (mRes.ok) {
          setModules(mData.modules ?? []);
          if (mData.modules?.[0]?.id) {
            setQModule((prev) => prev || mData.modules[0].id);
          }
        }
        if (iRes.ok) {
          setIndicators(iData.indicators ?? []);
          if (iData.indicators?.[0]?.id) {
            setQInd((prev) => prev || iData.indicators[0].id);
          }
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filterModule, filterPurpose]);

  async function handleCreateQuestion(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setMsg(null);

    const res = await fetch("/api/teacher/questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        module_id: qModule,
        indicator_id: qInd,
        purpose: qPurpose,
        form: qPurpose === "test" ? qForm : null,
        stem: qStem,
        answer_type: qType,
        numeric_answer: qType === "numeric" ? Number(qNumAns) : null,
        numeric_tolerance: qType === "numeric" ? Number(qNumTol) || 0 : null,
        explanation: qExp,
        base_xp: qPurpose === "test" ? 0 : 10,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data?.error?.message ?? "Gagal membuat soal.");
      return;
    }

    if (qType === "mcq" && data.question?.id) {
      const options = [
        { label: "A", option_text: optA, is_correct: correctLabel === "A", feedback: "" },
        { label: "B", option_text: optB, is_correct: correctLabel === "B", feedback: "" },
        { label: "C", option_text: optC, is_correct: correctLabel === "C", feedback: "" },
        { label: "D", option_text: optD, is_correct: correctLabel === "D", feedback: "" },
      ].filter((o) => o.option_text.trim().length > 0);

      if (options.length >= 2) {
        await fetch(`/api/teacher/questions/${data.question.id}/options`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(options),
        });
      }
    }

    setQStem("");
    setQExp("");
    setOptA("");
    setOptB("");
    setOptC("");
    setOptD("");
    setMsg("Soal berhasil ditambahkan ke bank soal.");
    await loadAll();
  }

  async function handlePair(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    const res = await fetch("/api/teacher/questions/pair", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question_a_id: pairA, question_b_id: pairB }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data?.error?.message ?? "Gagal memasangkan soal.");
      return;
    }
    setMsg("Soal Form A dan Form B berhasil dipasangkan.");
    await loadAll();
  }

  async function handleLock(id: string) {
    setErr(null);
    setMsg(null);
    const res = await fetch(`/api/teacher/questions/${id}/lock`, {
      method: "POST",
    });
    if (res.ok) {
      setMsg("Soal tes telah dikunci permanen.");
      await loadAll();
    }
  }

  const formAOptions = questions.filter((q) => q.purpose === "test" && q.form === "A");
  const formBOptions = questions.filter((q) => q.purpose === "test" && q.form === "B");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--brand-navy)]">
          Bank Soal &amp; Pasangan Form A/B
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Setiap soal wajib memiliki indikator literasi sains. Soal tes terkunci
          permanen setelah dipakai sesi tes siswa.
        </p>
      </div>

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

      {/* Filters */}
      <div className="flex flex-wrap gap-3 rounded-2xl border border-[var(--border-subtle)] bg-white p-4 shadow-xs">
        <select
          aria-label="Filter modul"
          value={filterModule}
          onChange={(e) => setFilterModule(e.target.value)}
          className="rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-sm"
        >
          <option value="">Semua Modul</option>
          {modules.map((m) => (
            <option key={m.id} value={m.id}>
              {m.title}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter tujuan soal"
          value={filterPurpose}
          onChange={(e) => setFilterPurpose(e.target.value)}
          className="rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-sm"
        >
          <option value="">Semua Tujuan</option>
          <option value="test">Tes (Pre/Post)</option>
          <option value="mission">Misi</option>
          <option value="practice">Latihan</option>
        </select>
      </div>

      {/* Table */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-xs">
        {loading ? (
          <div className="flex items-center gap-2 text-sm text-[var(--text-muted)]">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Memuat bank soal...</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b text-xs uppercase text-[var(--text-muted)]">
                <tr>
                  <th className="py-2 pr-3">Modul</th>
                  <th className="py-2 pr-3">Tujuan</th>
                  <th className="py-2 pr-3">Indikator</th>
                  <th className="py-2 pr-3">Form</th>
                  <th className="py-2 pr-3">Pasangan</th>
                  <th className="py-2 pr-3">Pertanyaan</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {questions.map((q) => (
                  <tr key={q.id} className="border-b last:border-0">
                    <td className="py-2.5 pr-3 font-mono text-xs">
                      M{q.modules?.order_no ?? "-"}
                    </td>
                    <td className="py-2.5 pr-3 capitalize">{q.purpose}</td>
                    <td className="py-2.5 pr-3 font-mono font-bold text-[var(--brand-primary)]">
                      {q.science_indicators?.code ?? "-"}
                    </td>
                    <td className="py-2.5 pr-3 font-mono">{q.form ?? "-"}</td>
                    <td className="py-2.5 pr-3">
                      {q.purpose === "test" ? (
                        q.is_paired ? (
                          <span className="rounded bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                            Lengkap
                          </span>
                        ) : (
                          <span className="rounded bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">
                            Belum
                          </span>
                        )
                      ) : (
                        "-"
                      )}
                    </td>
                    <td className="max-w-md py-2.5 pr-3">
                      <p className="line-clamp-2 text-[var(--text-primary)]">
                        {q.stem}
                      </p>
                    </td>
                    <td className="py-2.5">
                      {q.is_locked ? (
                        <span className="inline-flex items-center gap-1 rounded bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-800">
                          <Lock className="h-3 w-3" aria-hidden="true" />
                          Terkunci
                        </span>
                      ) : q.purpose === "test" ? (
                        <button
                          type="button"
                          onClick={() => handleLock(q.id)}
                          className="rounded bg-slate-100 px-2 py-1 text-xs font-semibold text-[var(--brand-navy)] hover:bg-slate-200"
                        >
                          Kunci
                        </button>
                      ) : (
                        <span className="text-xs text-[var(--text-muted)]">
                          Aktif
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Pair A-B Panel & Create Question */}
      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={handlePair}
          className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-xs"
        >
          <div className="flex items-center gap-2 text-base font-bold text-[var(--brand-navy)]">
            <Link2 className="h-4 w-4 text-[var(--brand-primary)]" aria-hidden="true" />
            <h2>Pasangkan Soal Tes Form A &amp; Form B</h2>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            Pilih satu soal Form A dan satu soal Form B pada modul serta
            indikator yang sama.
          </p>

          <select
            required
            value={pairA}
            onChange={(e) => setPairA(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs"
          >
            <option value="">Pilih Soal Form A...</option>
            {formAOptions.map((q) => (
              <option key={q.id} value={q.id}>
                [M{q.modules?.order_no} • {q.science_indicators?.code}]{" "}
                {q.stem.slice(0, 80)}
              </option>
            ))}
          </select>

          <select
            required
            value={pairB}
            onChange={(e) => setPairB(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs"
          >
            <option value="">Pilih Soal Form B...</option>
            {formBOptions.map((q) => (
              <option key={q.id} value={q.id}>
                [M{q.modules?.order_no} • {q.science_indicators?.code}]{" "}
                {q.stem.slice(0, 80)}
              </option>
            ))}
          </select>

          <button
            type="submit"
            className="rounded-xl bg-[var(--brand-navy)] px-4 py-2 text-sm font-semibold text-white"
          >
            Pasangkan Form A-B
          </button>
        </form>

        <form
          onSubmit={handleCreateQuestion}
          className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-xs"
        >
          <h2 className="text-base font-bold text-[var(--brand-navy)]">
            Buat Soal Baru
          </h2>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={qModule}
              onChange={(e) => setQModule(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs"
            >
              {modules.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
            <select
              value={qInd}
              onChange={(e) => setQInd(e.target.value)}
              className="rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs"
            >
              {indicators.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.code}: {i.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <select
              value={qPurpose}
              onChange={(e) =>
                setQPurpose(e.target.value as "test" | "practice" | "mission")
              }
              className="rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs"
            >
              <option value="test">Tes</option>
              <option value="practice">Latihan</option>
              <option value="mission">Misi</option>
            </select>
            {qPurpose === "test" && (
              <select
                value={qForm}
                onChange={(e) => setQForm(e.target.value as "A" | "B")}
                className="rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs"
              >
                <option value="A">Form A</option>
                <option value="B">Form B</option>
              </select>
            )}
            <select
              value={qType}
              onChange={(e) => setQType(e.target.value as "mcq" | "numeric")}
              className="rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs"
            >
              <option value="mcq">Pilihan Ganda</option>
              <option value="numeric">Numerik</option>
            </select>
          </div>

          <textarea
            rows={2}
            required
            value={qStem}
            onChange={(e) => setQStem(e.target.value)}
            placeholder="Teks soal (mendukung KaTeX $...$)..."
            className="w-full rounded-xl border border-[var(--border-subtle)] p-2.5 text-sm"
          />

          {qType === "mcq" ? (
            <div className="space-y-1.5">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={optA}
                  onChange={(e) => setOptA(e.target.value)}
                  placeholder="Opsi A"
                  className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  required
                  value={optB}
                  onChange={(e) => setOptB(e.target.value)}
                  placeholder="Opsi B"
                  className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  value={optC}
                  onChange={(e) => setOptC(e.target.value)}
                  placeholder="Opsi C"
                  className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  value={optD}
                  onChange={(e) => setOptD(e.target.value)}
                  placeholder="Opsi D"
                  className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs"
                />
              </div>
              <select
                value={correctLabel}
                onChange={(e) =>
                  setCorrectLabel(e.target.value as "A" | "B" | "C" | "D")
                }
                className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs"
              >
                <option value="A">Kunci Benar: A</option>
                <option value="B">Kunci Benar: B</option>
                <option value="C">Kunci Benar: C</option>
                <option value="D">Kunci Benar: D</option>
              </select>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                step="any"
                required
                value={qNumAns}
                onChange={(e) => setQNumAns(e.target.value)}
                placeholder="Kunci numerik"
                className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs"
              />
              <input
                type="number"
                step="any"
                value={qNumTol}
                onChange={(e) => setQNumTol(e.target.value)}
                placeholder="Toleransi (mis. 0.5)"
                className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs"
              />
            </div>
          )}

          <input
            type="text"
            value={qExp}
            onChange={(e) => setQExp(e.target.value)}
            placeholder="Pembahasan langkah demi langkah"
            className="w-full rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs"
          />

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-sm font-semibold text-white"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Simpan Soal</span>
          </button>
        </form>
      </div>
    </div>
  );
}
