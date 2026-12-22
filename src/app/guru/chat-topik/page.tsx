"use client";

import { useEffect, useState } from "react";
import { Loader2, MessageSquareText } from "lucide-react";

interface TopicSummary {
  topic_tag: string;
  count: number;
  samples: string[];
}

export default function TeacherChatTopicsPage() {
  const [modules, setModules] = useState<Array<{ id: string; title: string }>>([]);
  const [moduleId, setModuleId] = useState("");
  const [topics, setTopics] = useState<TopicSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/teacher/modules", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setModules(d.modules ?? []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    const qs = moduleId ? `?module_id=${moduleId}` : "";
    fetch(`/api/teacher/analytics/chat-topics${qs}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (active) setTopics(d.topics ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [moduleId]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--brand-navy)]">
          Ringkasan Topik Chatbot &amp; Miskonsepsi
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Pantau topik yang paling sering ditanyakan siswa untuk mendeteksi
          kesulitan konsep tanpa mengekspos identitas asli siswa.
        </p>
      </div>

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-white p-4 shadow-xs">
        <select
          aria-label="Filter modul topik chatbot"
          value={moduleId}
          onChange={(e) => setModuleId(e.target.value)}
          className="rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-sm"
        >
          <option value="">Semua Modul</option>
          {modules.map((m) => (
            <option key={m.id} value={m.id}>
              {m.title}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-[var(--text-muted)]">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>Memuat ringkasan topik...</span>
        </div>
      ) : topics.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-white p-8 text-center text-sm text-[var(--text-muted)]">
          Belum ada data topik percakapan chatbot.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {topics.map((t) => (
            <div
              key={t.topic_tag}
              className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono text-sm font-bold text-[var(--brand-primary)]">
                  <MessageSquareText className="h-4 w-4" aria-hidden="true" />
                  {t.topic_tag}
                </span>
                <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 font-mono text-xs font-bold text-[var(--brand-navy)]">
                  {t.count} pertanyaan
                </span>
              </div>

              <ul className="mt-3 space-y-1.5 text-xs text-[var(--text-secondary)]">
                {t.samples.map((s, idx) => (
                  <li
                    key={idx}
                    className="rounded-lg bg-[var(--bg-canvas)] px-3 py-2 italic"
                  >
                    &ldquo;{s}&rdquo;
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
