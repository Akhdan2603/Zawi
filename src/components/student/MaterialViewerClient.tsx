"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MathText } from "@/components/physics/MathText";
import { EmbedViewer } from "@/components/physics/EmbedViewer";
import { FlashcardDeck } from "@/components/physics/FlashcardDeck";
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  Clock,
  Loader2,
  Sparkles,
} from "lucide-react";

interface MaterialViewerClientProps {
  moduleId: string;
  moduleTitle: string;
  material: {
    id: string;
    type: "text" | "video" | "simulation" | "flashcard";
    title: string;
    content: string;
    embed_url: string | null;
    is_required: boolean;
  };
  initialCompleted: boolean;
  minDwellSeconds: number;
  openedAtIso: string;
  nextMaterialId: string | null;
}

export function MaterialViewerClient({
  moduleId,
  moduleTitle,
  material,
  initialCompleted,
  minDwellSeconds,
  openedAtIso,
  nextMaterialId,
}: MaterialViewerClientProps) {
  const router = useRouter();
  const [completed, setCompleted] = useState(initialCompleted);
  const [secondsLeft, setSecondsLeft] = useState(() => {
    if (initialCompleted) return 0;
    const elapsed = Math.floor(
      (Date.now() - new Date(openedAtIso).getTime()) / 1000
    );
    return Math.max(0, minDwellSeconds - Math.max(0, elapsed));
  });
  const [submitting, setSubmitting] = useState(false);
  const [xpFeedback, setXpFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (completed || secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [completed, secondsLeft]);

  async function handleComplete() {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/materials/${material.id}/complete`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(
          data?.error?.message ?? "Belum dapat menandai materi selesai."
        );
        setSubmitting(false);
        return;
      }
      setCompleted(true);
      if (data.xp > 0) {
        setXpFeedback(`Materi selesai! Anda memperoleh +${data.xp} XP.`);
      } else {
        setXpFeedback("Materi telah ditandai selesai.");
      }
      router.refresh();
    } catch {
      setErrorMsg("Gagal menghubungi server.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <Link
          href={`/app/modul/${moduleId}`}
          className="font-semibold text-[var(--brand-primary)] hover:underline"
        >
          ← Kembali ke {moduleTitle}
        </Link>
        <Link
          href={`/app/chat?moduleId=${moduleId}`}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--brand-navy)] hover:bg-[var(--bg-subtle)]"
        >
          <Bot className="h-4 w-4 text-amber-600" aria-hidden="true" />
          <span>Tanya Chatbot Socratic</span>
        </Link>
      </div>

      <article className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-sm sm:p-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs font-semibold uppercase text-[var(--brand-primary)]">
              {material.type}
            </span>
            <h1 className="mt-2 text-xl font-bold text-[var(--brand-navy)] sm:text-2xl">
              {material.title}
            </h1>
          </div>
          {completed && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>Selesai</span>
            </span>
          )}
        </div>

        {(material.type === "video" || material.type === "simulation") &&
          material.embed_url && (
            <div className="mb-6">
              <EmbedViewer
                url={material.embed_url}
                title={material.title}
                kind={material.type}
              />
            </div>
          )}

        {material.type === "flashcard" ? (
          <FlashcardDeck rawJson={material.content} />
        ) : (
          <MathText content={material.content} />
        )}

        {errorMsg && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {xpFeedback && (
          <div
            role="status"
            className="mt-6 flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-semibold text-emerald-900"
          >
            <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{xpFeedback}</span>
          </div>
        )}

        <div className="mt-8 flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
          {!completed ? (
            <button
              type="button"
              disabled={secondsLeft > 0 || submitting}
              onClick={handleComplete}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent-conservation)] px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:bg-slate-300 disabled:text-slate-700"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : secondsLeft > 0 ? (
                <Clock className="h-4 w-4" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {secondsLeft > 0
                  ? `Tandai Selesai (${secondsLeft} dtk)`
                  : "Tandai Materi Selesai"}
              </span>
            </button>
          ) : (
            <span className="text-sm font-semibold text-emerald-700">
              Progres materi ini sudah tercatat.
            </span>
          )}

          {nextMaterialId ? (
            <Link
              href={`/app/modul/${moduleId}/materi/${nextMaterialId}`}
              className="inline-flex items-center justify-center rounded-xl bg-[var(--brand-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--brand-primary-hover)]"
            >
              Materi Berikutnya →
            </Link>
          ) : (
            <Link
              href={`/app/modul/${moduleId}`}
              className="inline-flex items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-white px-5 py-2.5 text-sm font-semibold text-[var(--brand-navy)] hover:bg-[var(--bg-subtle)]"
            >
              Lanjut ke Misi Modul →
            </Link>
          )}
        </div>
      </article>
    </div>
  );
}
