"use client";

import { useEffect, useRef, useState } from "react";
import { MathText } from "@/components/physics/MathText";
import { RESEARCH_CONFIG } from "@/lib/config/research";
import {
  AlertCircle,
  Bot,
  Loader2,
  Plus,
  Send,
  ShieldCheck,
} from "lucide-react";

interface ModuleOption {
  id: string;
  title: string;
  learning_unlocked: boolean;
}

interface ChatMessageItem {
  id: string;
  role: "user" | "assistant";
  content: string;
  provider?: string;
}

interface ChatbotClientProps {
  modules: ModuleOption[];
  initialModuleId: string;
  initialQuestionId: string | null;
  initialQuestionStem: string | null;
  initialQuota: {
    used: number;
    limit: number;
    remaining: number;
    mode: "ai" | "hint_only";
  };
  hasActiveTest: boolean;
}

export function ChatbotClient({
  modules,
  initialModuleId,
  initialQuestionId,
  initialQuestionStem,
  initialQuota,
  hasActiveTest,
}: ChatbotClientProps) {
  const unlockedModules = modules.filter((m) => m.learning_unlocked);
  const [moduleId, setModuleId] = useState(
    unlockedModules.find((m) => m.id === initialModuleId)?.id ??
      unlockedModules[0]?.id ??
      ""
  );
  const [questionId, setQuestionId] = useState<string | null>(initialQuestionId);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [input, setInput] = useState("");
  const [remainingQuota, setRemainingQuota] = useState(initialQuota.remaining);
  const [mode, setMode] = useState<"ai" | "hint_only">(initialQuota.mode);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const maxChars = RESEARCH_CONFIG.chatbot.maxInputChars;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function ensureSession(targetModuleId: string, targetQId: string | null) {
    if (sessionId) return sessionId;
    const res = await fetch("/api/chat/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        module_id: targetModuleId,
        question_id: targetQId,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error?.message ?? "Gagal membuat sesi chat.");
    }
    setSessionId(data.session_id);
    return data.session_id as string;
  }

  async function handleNewSession() {
    setSessionId(null);
    setMessages([]);
    setQuestionId(null);
    setErrorMsg(null);
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!moduleId || !input.trim() || sending || hasActiveTest) return;

    const text = input.trim();
    setErrorMsg(null);
    setSending(true);

    const tempUserId = `temp-user-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      { id: tempUserId, role: "user", content: text },
    ]);
    setInput("");

    try {
      const sid = await ensureSession(moduleId, questionId);
      const res = await fetch(`/api/chat/sessions/${sid}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: text }),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data?.error?.message ?? "Gagal mengirim pesan.");
        setSending(false);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          role: "assistant",
          content: data.reply,
          provider: data.mode,
        },
      ]);
      setRemainingQuota(data.remaining_quota ?? 0);
      setMode(data.mode ?? "ai");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Terjadi kesalahan koneksi."
      );
    } finally {
      setSending(false);
    }
  }

  if (hasActiveTest) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-amber-300 bg-amber-50 p-6 text-sm text-amber-950">
        <p className="font-bold">Chatbot Dinonaktifkan Sementara</p>
        <p className="mt-1">
          Anda memiliki sesi tes penelitian yang sedang berlangsung. Selesaikan
          dan kumpulkan tes terlebih dahulu untuk menggunakan Chatbot Socratic.
        </p>
      </div>
    );
  }

  if (unlockedModules.length === 0) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-[var(--border-subtle)] bg-white p-6 text-sm text-[var(--text-secondary)]">
        Belum ada modul belajar yang terbuka. Selesaikan pretest modul 1
        terlebih dahulu untuk berdiskusi dengan Pendamping Fisika.
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4">
      {/* Top Bar (Wireframe 14.5 PDF) */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
              <Bot className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-base font-bold text-[var(--brand-navy)] sm:text-lg">
                Pendamping Fisika (Chatbot Socratic)
              </h1>
              <p className="text-xs text-[var(--text-muted)]">
                Sisa kuota hari ini:{" "}
                <strong className="font-mono text-[var(--brand-navy)]">
                  {remainingQuota} pesan
                </strong>{" "}
                • Mode:{" "}
                <span className="font-semibold">
                  {mode === "ai" ? "AI Socratic" : "Petunjuk Tertulis"}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Pilih modul diskusi"
              value={moduleId}
              onChange={(e) => {
                setModuleId(e.target.value);
                setSessionId(null);
                setMessages([]);
                setQuestionId(null);
              }}
              className="rounded-xl border border-[var(--border-subtle)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--brand-navy)]"
            >
              {unlockedModules.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleNewSession}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--brand-navy)] hover:bg-slate-200"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sesi Baru</span>
            </button>
          </div>
        </div>

        {initialQuestionStem && questionId && (
          <div className="mt-3 rounded-xl border border-blue-200 bg-blue-50/70 p-3 text-xs text-blue-950">
            <span className="font-bold">Konteks Soal Aktif: </span>
            <span>{initialQuestionStem}</span>
          </div>
        )}
      </div>

      {/* Chat Messages Area */}
      <div className="flex min-h-[360px] max-h-[55vh] flex-col gap-3 overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-white p-4 shadow-xs sm:p-5">
        {messages.length === 0 ? (
          <div className="my-auto space-y-2 text-center text-sm text-[var(--text-muted)]">
            <p className="font-semibold text-[var(--brand-navy)]">
              Halo! Saya Pendamping Fisika untuk topik Usaha dan Energi.
            </p>
            <p className="mx-auto max-w-md text-xs">
              Tanyakan konsep yang masih membingungkan atau langkah pengerjaan
              soal. Saya akan memandumu dengan pertanyaan bertahap tanpa
              membocorkan kunci jawaban.
            </p>
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${
                m.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                  m.role === "user"
                    ? "bg-[var(--brand-primary)] text-white"
                    : "border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)]"
                }`}
              >
                {m.role === "user" ? (
                  <p className="whitespace-pre-wrap">{m.content}</p>
                ) : (
                  <MathText content={m.content} className="text-sm" />
                )}
              </div>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Input Area */}
      <form
        onSubmit={handleSend}
        className="rounded-2xl border border-[var(--border-subtle)] bg-white p-3.5 shadow-xs"
      >
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={input}
            maxLength={maxChars}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ketik pertanyaanmu seputar Usaha & Energi (maks 500 karakter)..."
            className="flex-1 rounded-xl border border-[var(--border-subtle)] px-3.5 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-primary-hover)] disabled:opacity-50"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
            <span>Kirim</span>
          </button>
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
            <span>
              Jawaban chatbot dapat keliru; periksa kembali dengan materi.
              Jangan kirim data pribadi.
            </span>
          </span>
          <span className="font-mono">
            {input.length}/{maxChars}
          </span>
        </div>
      </form>
    </div>
  );
}
