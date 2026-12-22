import { NextRequest } from "next/server";
import { z } from "zod";
import crypto from "crypto";
import { apiError, apiSuccess } from "@/lib/api/response";
import { requireTeacherApi } from "@/lib/auth/teacher-guard";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

function generateJoinCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 8; i++) {
    out += alphabet[crypto.randomInt(0, alphabet.length)];
  }
  return out;
}

const createCohortSchema = z.object({
  name: z.string().trim().min(2).max(80),
  group_type: z.enum(["treatment", "control"]),
});

export async function GET() {
  const guard = await requireTeacherApi();
  if (!guard.ok) return guard.response;

  const admin = createSupabaseAdminClient();
  const [{ data: cohorts }, { data: students }, { data: windows }] =
    await Promise.all([
      admin.from("cohorts").select("*").order("created_at", { ascending: false }),
      admin
        .from("profiles")
        .select("id, cohort_id")
        .eq("role", "student")
        .not("cohort_id", "is", null),
      admin.from("cohort_test_windows").select("*"),
    ]);

  const countMap = new Map<string, number>();
  for (const s of students ?? []) {
    if (s.cohort_id) {
      countMap.set(s.cohort_id, (countMap.get(s.cohort_id) ?? 0) + 1);
    }
  }

  return apiSuccess({
    cohorts: (cohorts ?? []).map((c) => ({
      ...c,
      student_count: countMap.get(c.id) ?? 0,
      windows: (windows ?? []).filter((w) => w.cohort_id === c.id),
    })),
  });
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

  const parsed = createCohortSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(400, "VALIDATION_ERROR", "Data kelas tidak valid.");
  }

  const admin = createSupabaseAdminClient();
  const joinCode = generateJoinCode();

  const { data, error } = await admin
    .from("cohorts")
    .insert({
      created_by: guard.ctx.userId,
      name: parsed.data.name,
      group_type: parsed.data.group_type,
      join_code: joinCode,
      is_active: true,
    })
    .select("*")
    .single();

  if (error || !data) {
    return apiError(500, "INTERNAL_ERROR", "Gagal membuat kelas baru.");
  }

  return apiSuccess({ cohort: data }, 201);
}
