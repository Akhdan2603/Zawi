"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, RotateCw } from "lucide-react";

interface FlashcardItem {
  front: string;
  back: string;
}

export function FlashcardDeck({ rawJson }: { rawJson: string }) {
  let cards: FlashcardItem[] = [];
  try {
    const parsed = JSON.parse(rawJson);
    if (Array.isArray(parsed)) {
      cards = parsed.filter(
        (c): c is FlashcardItem =>
          typeof c?.front === "string" && typeof c?.back === "string"
      );
    }
  } catch {
    cards = [];
  }

  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  if (cards.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-[var(--border-subtle)] p-6 text-center text-sm text-[var(--text-muted)]">
        Belum ada kartu konsep pada materi ini.
      </p>
    );
  }

  const active = cards[index];

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        aria-pressed={flipped}
        className="flex min-h-44 w-full flex-col items-center justify-center rounded-2xl border-2 border-[var(--brand-primary)]/30 bg-gradient-to-br from-white to-[var(--bg-subtle)] p-6 text-center shadow-sm transition hover:border-[var(--brand-primary)]"
      >
        <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-[var(--brand-primary)] shadow-xs">
          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{flipped ? "Jawaban / Konsep" : "Pertanyaan — Ketuk untuk balik"}</span>
        </span>
        <p className="text-base font-semibold text-[var(--brand-navy)] sm:text-lg">
          {flipped ? active.back : active.front}
        </p>
      </button>

      <div className="flex items-center justify-between text-sm">
        <button
          type="button"
          onClick={() => {
            setIndex((i) => (i - 1 + cards.length) % cards.length);
            setFlipped(false);
          }}
          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-1.5 font-semibold text-[var(--brand-navy)] hover:bg-[var(--bg-subtle)]"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span>Sebelumnya</span>
        </button>
        <span className="font-mono text-xs text-[var(--text-muted)]">
          Kartu {index + 1} / {cards.length}
        </span>
        <button
          type="button"
          onClick={() => {
            setIndex((i) => (i + 1) % cards.length);
            setFlipped(false);
          }}
          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-1.5 font-semibold text-[var(--brand-navy)] hover:bg-[var(--bg-subtle)]"
        >
          <span>Berikutnya</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
