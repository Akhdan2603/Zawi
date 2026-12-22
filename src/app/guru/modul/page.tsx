"use client";

import { useCallback, useEffect, useState } from "react";
import { MathText } from "@/components/physics/MathText";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";

interface MaterialItem {
  id: string;
  module_id: string;
  type: "text" | "video" | "simulation" | "flashcard";
  title: string;
  content: string;
  embed_url: string | null;
  is_required: boolean;
  is_visible: boolean;
  order_no: number;
}

interface MissionItem {
  id: string;
  module_id: string;
  title: string;
  scenario: string;
  xp_reward: number;
  is_required: boolean;
  order_no: number;
}

interface ModuleItem {
  id: string;
  title: string;
  learning_objective: string;
  order_no: number;
  is_published: boolean;
  materials: MaterialItem[];
  missions: MissionItem[];
}

export default function TeacherModulesPage() {
  const [modules, setModules] = useState<ModuleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // New module form
  const [newModTitle, setNewModTitle] = useState("");
  const [newModObj, setNewModObj] = useState("");
  const [newModOrder, setNewModOrder] = useState("5");

  // Material creator form
  const [matModuleId, setMatModuleId] = useState("");
  const [matType, setMatType] = useState<"text" | "video" | "simulation" | "flashcard">("text");
  const [matTitle, setMatTitle] = useState("");
  const [matContent, setMatContent] = useState("");
  const [matEmbed, setMatEmbed] = useState("");
  const [matRequired, setMatRequired] = useState(true);
  const [matVisible, setMatVisible] = useState(true);
  const [showPreview, setShowPreview] = useState(false);

  // Mission creator form
  const [misModuleId, setMisModuleId] = useState("");
  const [misTitle, setMisTitle] = useState("");
  const [misScenario, setMisScenario] = useState("");
  const [misXp, setMisXp] = useState("30");

  const loadModules = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/teacher/modules", { cache: "no-store" });
      const data = await res.json();
      if (res.ok) {
        setModules(data.modules ?? []);
        if (!matModuleId && data.modules?.[0]?.id) {
          setMatModuleId(data.modules[0].id);
          setMisModuleId(data.modules[0].id);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [matModuleId]);

  useEffect(() => {
    let active = true;
    fetch("/api/teacher/modules", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        setModules(data.modules ?? []);
        if (data.modules?.[0]?.id) {
          setMatModuleId((prev) => prev || data.modules[0].id);
          setMisModuleId((prev) => prev || data.modules[0].id);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleCreateModule(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    const res = await fetch("/api/teacher/modules", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: newModTitle,
        learning_objective: newModObj,
        order_no: Number(newModOrder) || 1,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data?.error?.message ?? "Gagal menambah modul.");
      return;
    }
    setNewModTitle("");
    setNewModObj("");
    setMsg("Modul berhasil dibuat.");
    await loadModules();
  }

  async function handleTogglePublish(mod: ModuleItem) {
    setErr(null);
    setMsg(null);
    const res = await fetch(`/api/teacher/modules/${mod.id}/publish`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_published: !mod.is_published }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data?.error?.message ?? "Gagal mengubah status terbit modul.");
      return;
    }
    setMsg(
      !mod.is_published ? "Modul berhasil diterbitkan." : "Modul ditarik ke draf."
    );
    await loadModules();
  }

  async function handleCreateMaterial(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    const res = await fetch("/api/teacher/materials", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        module_id: matModuleId,
        type: matType,
        title: matTitle,
        content: matContent,
        embed_url: matEmbed.trim() || null,
        is_required: matRequired,
        is_visible: matVisible,
        order_no: 10,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data?.error?.message ?? "Gagal menyimpan materi.");
      return;
    }
    setMatTitle("");
    setMatContent("");
    setMatEmbed("");
    setMsg("Materi berhasil ditambahkan.");
    await loadModules();
  }

  async function handleDeleteMaterial(id: string) {
    setErr(null);
    setMsg(null);
    const res = await fetch(`/api/teacher/materials/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setErr(data?.error?.message ?? "Gagal menghapus materi.");
      return;
    }
    setMsg("Materi dihapus.");
    await loadModules();
  }

  async function handleCreateMission(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    const res = await fetch("/api/teacher/missions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        module_id: misModuleId,
        title: misTitle,
        scenario: misScenario,
        xp_reward: Number(misXp) || 30,
        is_required: true,
        order_no: 10,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data?.error?.message ?? "Gagal menambah misi.");
      return;
    }
    setMisTitle("");
    setMisScenario("");
    setMsg("Misi berhasil ditambahkan.");
    await loadModules();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--brand-navy)]">
          Kelola Modul, Materi &amp; Misi
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Atur materi teks KaTeX, embed YouTube/PhET tervalidasi, basis
          pengetahuan tersembunyi chatbot, dan skenario misi STEM.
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

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-[var(--text-muted)]">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>Memuat daftar modul...</span>
        </div>
      ) : (
        <div className="space-y-4">
          {modules.map((mod) => (
            <section
              key={mod.id}
              className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <span className="font-mono text-xs font-bold text-[var(--brand-primary)]">
                    Urutan #{mod.order_no}
                  </span>
                  <h2 className="text-lg font-bold text-[var(--brand-navy)]">
                    {mod.title}
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {mod.learning_objective}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleTogglePublish(mod)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold ${
                    mod.is_published
                      ? "bg-emerald-100 text-emerald-900 hover:bg-emerald-200"
                      : "bg-slate-200 text-slate-800 hover:bg-slate-300"
                  }`}
                >
                  {mod.is_published ? (
                    <>
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Terbit (Klik Tarik)</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Draf (Terbitkan)</span>
                    </>
                  )}
                </button>
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Materi ({mod.materials.length})
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-xs">
                    {mod.materials.map((mat) => (
                      <li
                        key={mat.id}
                        className="flex items-center justify-between gap-2 rounded-lg bg-[var(--bg-canvas)] px-3 py-2"
                      >
                        <div>
                          <span className="font-semibold text-[var(--brand-navy)]">
                            {mat.title}
                          </span>
                          <span className="ml-2 font-mono text-[10px] uppercase text-[var(--text-muted)]">
                            [{mat.type}] {!mat.is_visible && "• Khusus RAG"}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteMaterial(mat.id)}
                          aria-label={`Hapus ${mat.title}`}
                          className="text-rose-600 hover:text-rose-800"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Misi STEM ({mod.missions.length})
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-xs">
                    {mod.missions.map((mis) => (
                      <li
                        key={mis.id}
                        className="rounded-lg bg-[var(--bg-canvas)] px-3 py-2"
                      >
                        <p className="font-semibold text-[var(--brand-navy)]">
                          {mis.title} (+{mis.xp_reward} XP)
                        </p>
                        <p className="line-clamp-2 text-[var(--text-muted)]">
                          {mis.scenario}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Forms: Add Material & Add Mission */}
      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleCreateMaterial}
          className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[var(--brand-navy)]">
              Tambah Materi Baru
            </h2>
            <button
              type="button"
              onClick={() => setShowPreview((p) => !p)}
              className="text-xs font-semibold text-[var(--brand-primary)] hover:underline"
            >
              {showPreview ? "Tutup Pratinjau" : "Pratinjau KaTeX"}
            </button>
          </div>

          <select
            value={matModuleId}
            onChange={(e) => setMatModuleId(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-sm"
          >
            {modules.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-2">
            <select
              value={matType}
              onChange={(e) =>
                setMatType(
                  e.target.value as "text" | "video" | "simulation" | "flashcard"
                )
              }
              className="rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-sm"
            >
              <option value="text">Teks &amp; Rumus</option>
              <option value="video">Video YouTube</option>
              <option value="simulation">Simulasi PhET</option>
              <option value="flashcard">Flashcard</option>
            </select>
            <input
              type="text"
              required
              value={matTitle}
              onChange={(e) => setMatTitle(e.target.value)}
              placeholder="Judul materi"
              className="rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-sm"
            />
          </div>

          {(matType === "video" || matType === "simulation") && (
            <input
              type="url"
              required
              value={matEmbed}
              onChange={(e) => setMatEmbed(e.target.value)}
              placeholder="URL HTTPS YouTube atau PhET (phet.colorado.edu)"
              className="w-full rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-sm"
            />
          )}

          <textarea
            rows={4}
            value={matContent}
            onChange={(e) => setMatContent(e.target.value)}
            placeholder="Isi Markdown/KaTeX (mis. $$W = F s \cos\theta$$) atau JSON flashcard..."
            className="w-full rounded-xl border border-[var(--border-subtle)] p-3 font-mono text-xs"
          />

          {showPreview && matContent && (
            <div className="rounded-xl border border-slate-200 bg-[var(--bg-canvas)] p-3 text-sm">
              <MathText content={matContent} />
            </div>
          )}

          <div className="flex flex-wrap gap-4 text-xs">
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={matRequired}
                onChange={(e) => setMatRequired(e.target.checked)}
              />
              <span>Wajib sebelum posttest</span>
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={matVisible}
                onChange={(e) => setMatVisible(e.target.checked)}
              />
              <span>Tampil ke siswa (hilangkan centang jika khusus RAG chatbot)</span>
            </label>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-sm font-semibold text-white"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Simpan Materi</span>
          </button>
        </form>

        <div className="space-y-6">
          <form
            onSubmit={handleCreateMission}
            className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-xs"
          >
            <h2 className="text-base font-bold text-[var(--brand-navy)]">
              Tambah Misi Baru
            </h2>
            <select
              value={misModuleId}
              onChange={(e) => setMisModuleId(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-sm"
            >
              {modules.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                required
                value={misTitle}
                onChange={(e) => setMisTitle(e.target.value)}
                placeholder="Judul misi"
                className="col-span-2 rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-sm"
              />
              <input
                type="number"
                min={0}
                value={misXp}
                onChange={(e) => setMisXp(e.target.value)}
                placeholder="XP Bonus"
                className="rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-sm"
              />
            </div>
            <textarea
              rows={3}
              required
              value={misScenario}
              onChange={(e) => setMisScenario(e.target.value)}
              placeholder="Skenario kontekstual STEM..."
              className="w-full rounded-xl border border-[var(--border-subtle)] p-3 text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-navy)] px-4 py-2 text-sm font-semibold text-white"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Simpan Misi</span>
            </button>
          </form>

          <form
            onSubmit={handleCreateModule}
            className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-xs"
          >
            <h2 className="text-base font-bold text-[var(--brand-navy)]">
              Tambah Modul Baru
            </h2>
            <div className="grid grid-cols-4 gap-2">
              <input
                type="text"
                required
                value={newModTitle}
                onChange={(e) => setNewModTitle(e.target.value)}
                placeholder="Judul modul"
                className="col-span-3 rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-sm"
              />
              <input
                type="number"
                min={1}
                value={newModOrder}
                onChange={(e) => setNewModOrder(e.target.value)}
                placeholder="Urutan"
                className="rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-sm"
              />
            </div>
            <input
              type="text"
              required
              value={newModObj}
              onChange={(e) => setNewModObj(e.target.value)}
              placeholder="Tujuan pembelajaran (TP)"
              className="w-full rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-2 text-sm font-semibold text-[var(--brand-navy)]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Buat Modul (Draf)</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
