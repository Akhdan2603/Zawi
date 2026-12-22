"use client";

import { useState } from "react";
import { ExternalLink, Loader2 } from "lucide-react";

interface EmbedViewerProps {
  url: string;
  title: string;
  kind: "video" | "simulation";
}

export function EmbedViewer({ url, title, kind }: EmbedViewerProps) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-slate-950 shadow-sm">
      <div className="relative aspect-video w-full bg-slate-900">
        {!loaded && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-xs text-slate-300">
            <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
            <span>
              Memuat {kind === "simulation" ? "simulasi PhET" : "video pembelajaran"}...
            </span>
          </div>
        )}
        <iframe
          src={url}
          title={title}
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
          onLoad={() => setLoaded(true)}
          className="h-full w-full border-0"
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 px-4 py-2.5 text-xs text-slate-300">
        <span>
          {kind === "simulation"
            ? "Simulasi interaktif oleh PhET Colorado"
            : "Video pembelajaran tersemat (mode privasi)"}
        </span>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-amber-300 hover:underline"
        >
          <span>Buka di tab baru jika terblokir jaringan</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
