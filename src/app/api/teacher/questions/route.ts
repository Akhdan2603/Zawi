import { NextRequest } from "next/server";
import { z } from "zod";
import crypto from "crypto";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireTeacherApi } from "@/lib/auth/teacher-guard";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const createQuestionSchema = z.object({
  module_id: z.string().uuid(),
  mission_id: z.string().uuid().optional().nullable(),
  indicator_id: z.string().uuid(),
  purpose: z.enum(["test", "practice", "mission"]),
  form: z.enum(["A", "B"]).optional().nullable(),
  pair_key: z.string().uuid().optional().nullable(),
  stem: z.string().trim().min(5).max(5000),
  stimulus: z.any().optional().nullable(),
  answer_type: z.enum(["mcq", "numeric"]),
  numeric_answer: z.number().optional().nullable(),
  numeric_tolerance: z.number().min(0).optional().nullable(),
  explanation: z.string().trim().max(5000).default(""),
  base_xp: z.number().int().min(0).max(200).default(10),
});

export async function GET(req: NextRequest) {
  const guard = await requireTeacherApi();
  if (!guard.ok) return guard.response;

  const moduleId = req.nextUrl.searchParams.get("module_id");
  const purpose = req.nextUrl.searchParams.get("purpose");
  const indicatorId = req.nextUrl.searchParams.get("indicator_id");
  const form = req.nextUrl.searchParams.get("form");

  const admin = createSupabaseAdminClient();
  let query = admin
    .from("questions")
    .select(
      "*, modules(title, order_no), science_indicators(code, name), question_options(*), question_hints(*)"
    )
    .order("created_at", { ascending: true });

  if (moduleId) query = query.eq("module_id", moduleId);
  if (purpose) query = query.eq("purpose", purpose);
  if (indicatorId) query = query.eq("indicator_id", indicatorId);
  if (form) query = query.eq("form", form);

  const { data, error } = await query;
  if (error) {
    return apiError(500, "INTERNAL_ERROR", "Gagal memuat bank soal.");
  }

  // Compute pair completeness for test questions
  const pairFormMap = new Map<string, Set<string>>();
  for (const q of data ?? []) {
    if (q.purpose === "test" && q.pair_key && q.form) {
      const s = pairFormMap.get(q.pair_key) ?? new Set<string>();
      s.add(q.form);
      pairFormMap.set(q.pair_key, s);
    }
  }

  const enriched = (data ?? []).map((q) => {
    const forms = q.pair_key ? pairFormMap.get(q.pair_key) : null;
    const isPaired = Boolean(forms && forms.has("A") && forms.has("B"));
    return {
      ...q,
      is_paired: q.purpose === "test" ? isPaired : null,
    };
  });

  return apiSuccess({ questions: enriched });
}

export async function POST(req: NextRequest) {
  const guard = await requireTeacherApi();
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError(400, "BAD_REQUEST", "Body JSON tidak valid.");
  }

  const parsed = createQuestionSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      400,
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Data soal tidak valid."
    );
  }

  const d = parsed.data;
  if (d.purpose === "test" && !d.form) {
    return apiError(
      400,
      "VALIDATION_ERROR",
      "Soal tes wajib memiliki Form A atau B."
    );
  }
  if (
    d.answer_type === "numeric" &&
    (d.numeric_answer === null || d.numeric_answer === undefined)
  ) {
    return apiError(
      400,
      "VALIDATION_ERROR",
      "Soal numerik wajib memiliki kunci jawaban angka."
    );
  }

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("questions")
    .insert({
      module_id: d.module_id,
      mission_id: d.purpose === "mission" ? d.mission_id ?? null : null,
      indicator_id: d.indicator_id,
      purpose: d.purpose,
      form: d.purpose === "test" ? d.form : null,
      pair_key: d.purpose === "test" ? d.pair_key ?? crypto.randomUUID() : null,
      stem: d.stem,
      stimulus: d.stimulus ?? null,
      answer_type: d.answer_type,
      numeric_answer: d.answer_type === "numeric" ? d.numeric_answer : null,
      numeric_tolerance:
        d.answer_type === "numeric" ? d.numeric_tolerance ?? 0 : null,
      explanation: d.explanation,
      base_xp: d.purpose === "test" ? 0 : d.base_xp,
      is_locked: false,
    })
    .select("*")
    .single();

  if (error || !data) {
    return apiError(500, "INTERNAL_ERROR", "Gagal menambahkan soal baru.");
  }

  return apiSuccess({ question: data }, 201);
}
