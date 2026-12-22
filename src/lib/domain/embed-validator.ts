import { RESEARCH_CONFIG } from "@/lib/config/research";

export interface EmbedValidationResult {
  valid: boolean;
  normalizedUrl: string | null;
  provider: "phet" | "youtube" | null;
  error?: string;
}

/**
 * Memvalidasi dan menormalkan URL embed pihak ketiga agar hanya mengizinkan
 * domain PhET Colorado dan YouTube sesuai kebijakan CSP (Bagian 15.3 PDF).
 */
export function validateAndNormalizeEmbedUrl(rawUrl: string): EmbedValidationResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return {
      valid: false,
      normalizedUrl: null,
      provider: null,
      error: "URL embed tidak boleh kosong.",
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      normalizedUrl: null,
      provider: null,
      error: "Format URL tidak valid.",
    };
  }

  if (parsed.protocol !== "https:") {
    return {
      valid: false,
      normalizedUrl: null,
      provider: null,
      error: "URL embed wajib menggunakan protokol HTTPS.",
    };
  }

  const host = parsed.hostname.toLowerCase();
  const allowedDomains: readonly string[] =
    RESEARCH_CONFIG.learning.allowedEmbedDomains;
  const allowed = allowedDomains.includes(host);
  if (!allowed) {
    return {
      valid: false,
      normalizedUrl: null,
      provider: null,
      error: "Domain tidak diizinkan. Hanya phet.colorado.edu dan YouTube yang diperbolehkan.",
    };
  }

  if (host === "phet.colorado.edu") {
    return {
      valid: true,
      normalizedUrl: parsed.toString(),
      provider: "phet",
    };
  }

  // Normalize YouTube URLs to privacy-enhanced youtube-nocookie.com/embed/<id>
  let videoId: string | null = null;
  if (host === "youtu.be") {
    videoId = parsed.pathname.replace(/^\/+/, "").split("/")[0] || null;
  } else if (parsed.pathname.startsWith("/embed/")) {
    videoId = parsed.pathname.replace("/embed/", "").split("/")[0] || null;
  } else if (parsed.pathname === "/watch") {
    videoId = parsed.searchParams.get("v");
  }

  if (!videoId || !/^[A-Za-z0-9_-]{6,20}$/.test(videoId)) {
    return {
      valid: false,
      normalizedUrl: null,
      provider: null,
      error: "ID video YouTube tidak valid.",
    };
  }

  return {
    valid: true,
    normalizedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
    provider: "youtube",
  };
}
