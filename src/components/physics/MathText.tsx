"use client";

import katex from "katex";

interface MathTextProps {
  content: string;
  className?: string;
}

function escapeHtml(raw: string): string {
  return raw
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderLatex(tex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(tex.trim(), {
      displayMode,
      throwOnError: false,
      output: "htmlAndMathml",
      strict: false,
    });
  } catch {
    return `<code>${escapeHtml(tex)}</code>`;
  }
}

function renderInlineMarkdownAndMath(text: string): string {
  // Extract inline math $...$ first to avoid escaping TeX symbols inside formulas
  const tokens: Array<{ type: "text" | "math"; value: string }> = [];
  const regex = /\$([^$\n]+?)\$/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: "text", value: text.slice(lastIndex, match.index) });
    }
    tokens.push({ type: "math", value: match[1] });
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < text.length) {
    tokens.push({ type: "text", value: text.slice(lastIndex) });
  }

  return tokens
    .map((tok) => {
      if (tok.type === "math") {
        return renderLatex(tok.value, false);
      }
      let safe = escapeHtml(tok.value);
      safe = safe.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
      safe = safe.replace(/\*(.+?)\*/g, "<em>$1</em>");
      safe = safe.replace(
        /`([^`]+?)`/g,
        '<code class="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.88em] text-slate-800">$1</code>'
      );
      return safe;
    })
    .join("");
}

/**
 * Merender teks materi/soal berbahasa Indonesia dengan Markdown ringan + KaTeX
 * (mendukung inline $...$ dan block $$...$$ serta MathML untuk pembaca layar).
 */
export function MathText({ content, className = "" }: MathTextProps) {
  if (!content) return null;

  // Split display math blocks $$...$$
  const segments: Array<{ type: "md" | "display_math"; value: string }> = [];
  const blockRegex = /\$\$([\s\S]+?)\$\$/g;
  let lastIdx = 0;
  let blockMatch: RegExpExecArray | null;

  while ((blockMatch = blockRegex.exec(content)) !== null) {
    if (blockMatch.index > lastIdx) {
      segments.push({
        type: "md",
        value: content.slice(lastIdx, blockMatch.index),
      });
    }
    segments.push({ type: "display_math", value: blockMatch[1] });
    lastIdx = blockRegex.lastIndex;
  }
  if (lastIdx < content.length) {
    segments.push({ type: "md", value: content.slice(lastIdx) });
  }

  return (
    <div className={`space-y-3 leading-relaxed text-[var(--text-secondary)] ${className}`}>
      {segments.map((seg, segIdx) => {
        if (seg.type === "display_math") {
          return (
            <div
              key={segIdx}
              className="my-3 overflow-x-auto rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-2 text-center text-[var(--brand-navy)]"
              dangerouslySetInnerHTML={{ __html: renderLatex(seg.value, true) }}
            />
          );
        }

        const lines = seg.value.split("\n");
        const blocks: Array<{ kind: string; lines: string[] }> = [];
        let currentList: { kind: "ul" | "ol"; lines: string[] } | null = null;

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line) {
            if (currentList) {
              blocks.push(currentList);
              currentList = null;
            }
            continue;
          }
          if (line.startsWith("- ")) {
            if (currentList && currentList.kind !== "ul") {
              blocks.push(currentList);
              currentList = null;
            }
            if (!currentList) currentList = { kind: "ul", lines: [] };
            currentList.lines.push(line.slice(2));
          } else if (/^\d+\.\s+/.test(line)) {
            if (currentList && currentList.kind !== "ol") {
              blocks.push(currentList);
              currentList = null;
            }
            if (!currentList) currentList = { kind: "ol", lines: [] };
            currentList.lines.push(line.replace(/^\d+\.\s+/, ""));
          } else {
            if (currentList) {
              blocks.push(currentList);
              currentList = null;
            }
            blocks.push({ kind: "line", lines: [line] });
          }
        }
        if (currentList) blocks.push(currentList);

        return (
          <div key={segIdx} className="space-y-2.5">
            {blocks.map((b, bIdx) => {
              if (b.kind === "ul") {
                return (
                  <ul key={bIdx} className="list-disc space-y-1.5 pl-5">
                    {b.lines.map((li, liIdx) => (
                      <li
                        key={liIdx}
                        dangerouslySetInnerHTML={{
                          __html: renderInlineMarkdownAndMath(li),
                        }}
                      />
                    ))}
                  </ul>
                );
              }
              if (b.kind === "ol") {
                return (
                  <ol key={bIdx} className="list-decimal space-y-1.5 pl-5">
                    {b.lines.map((li, liIdx) => (
                      <li
                        key={liIdx}
                        dangerouslySetInnerHTML={{
                          __html: renderInlineMarkdownAndMath(li),
                        }}
                      />
                    ))}
                  </ol>
                );
              }

              const textLine = b.lines[0];
              if (textLine.startsWith("### ")) {
                return (
                  <h3
                    key={bIdx}
                    className="pt-2 text-base font-bold text-[var(--brand-navy)] sm:text-lg"
                    dangerouslySetInnerHTML={{
                      __html: renderInlineMarkdownAndMath(textLine.slice(4)),
                    }}
                  />
                );
              }
              if (textLine.startsWith("## ")) {
                return (
                  <h2
                    key={bIdx}
                    className="pt-2 text-lg font-bold text-[var(--brand-navy)] sm:text-xl"
                    dangerouslySetInnerHTML={{
                      __html: renderInlineMarkdownAndMath(textLine.slice(3)),
                    }}
                  />
                );
              }
              if (textLine.startsWith("> ")) {
                return (
                  <blockquote
                    key={bIdx}
                    className="rounded-r-xl border-l-4 border-amber-500 bg-amber-50/70 px-4 py-3 text-sm text-amber-950"
                    dangerouslySetInnerHTML={{
                      __html: renderInlineMarkdownAndMath(textLine.slice(2)),
                    }}
                  />
                );
              }

              return (
                <p
                  key={bIdx}
                  dangerouslySetInnerHTML={{
                    __html: renderInlineMarkdownAndMath(textLine),
                  }}
                />
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
