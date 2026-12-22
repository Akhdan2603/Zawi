import { NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { apiError, apiSuccess } from "@/lib/api/response";

export const dynamic = "force-dynamic";

async function handleKeepAlive(req: NextRequest) {
  const expectedSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");
  const headerSecret = req.headers.get("x-cron-secret");

  if (!expectedSecret) {
    return apiError(500, "INTERNAL_ERROR", "Konfigurasi cron belum tersedia.");
  }

  const provided =
    headerSecret ||
    (authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null);

  if (provided !== expectedSecret) {
    return apiError(401, "UNAUTHORIZED", "Token cron tidak valid.");
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return apiError(500, "INTERNAL_ERROR", "Konfigurasi Supabase belum lengkap.");
  }

  const supabase = createClient(url, serviceKey, {
    auth: { persistSession: false },
  });

  const { error } = await supabase.from("modules").select("id").limit(1);
  if (error) {
    return apiError(500, "INTERNAL_ERROR", "Gagal menghubungi database.");
  }

  await supabase.from("app_events").insert({
    level: "info",
    type: "cron_keepalive",
    payload: { ok: true, timestamp: new Date().toISOString() },
  });

  return apiSuccess({ ok: true });
}

export async function POST(req: NextRequest) {
  return handleKeepAlive(req);
}

// Vercel Cron invokes GET by default; supporting GET with the same secret check
export async function GET(req: NextRequest) {
  return handleKeepAlive(req);
}
