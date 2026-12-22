import { createSupabaseAdminClient } from "@/lib/supabase/admin";

interface RateLimitOptions {
  key: string;
  action: string;
  maxRequests: number;
  windowSeconds: number;
}

interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

const memoryStore = new Map<string, number[]>();

/**
 * Pembatasan laju permintaan per kunci (siswa/IP) dan aksi.
 * Menggunakan memori lokal untuk unit test serta app_events PostgreSQL bila tersedia
 * agar konsisten di lingkungan serverless Vercel.
 */
export async function checkRateLimit(
  options: RateLimitOptions
): Promise<RateLimitResult> {
  const now = Date.now();
  const windowMs = options.windowSeconds * 1000;
  const bucketKey = `${options.action}:${options.key}`;

  // Persistent check via Supabase app_events when configured
  if (
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    try {
      const admin = createSupabaseAdminClient();
      const sinceIso = new Date(now - windowMs).toISOString();

      const { count, error } = await admin
        .from("app_events")
        .select("id", { count: "exact", head: true })
        .eq("type", `ratelimit_${options.action}`)
        .gte("created_at", sinceIso)
        .contains("payload", { key: options.key });

      if (!error && typeof count === "number") {
        if (count >= options.maxRequests) {
          return {
            allowed: false,
            remaining: 0,
            retryAfterSeconds: options.windowSeconds,
          };
        }

        await admin.from("app_events").insert({
          level: "info",
          type: `ratelimit_${options.action}`,
          payload: { key: options.key },
        });

        return {
          allowed: true,
          remaining: Math.max(0, options.maxRequests - count - 1),
          retryAfterSeconds: 0,
        };
      }
    } catch {
      // Fallback safely to in-memory limiter if DB call fails
    }
  }

  const timestamps = (memoryStore.get(bucketKey) ?? []).filter(
    (t) => now - t < windowMs
  );

  if (timestamps.length >= options.maxRequests) {
    const oldest = timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + windowMs - now) / 1000)
    );
    memoryStore.set(bucketKey, timestamps);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  timestamps.push(now);
  memoryStore.set(bucketKey, timestamps);

  return {
    allowed: true,
    remaining: Math.max(0, options.maxRequests - timestamps.length),
    retryAfterSeconds: 0,
  };
}

export function resetInMemoryRateLimit() {
  memoryStore.clear();
}
