import { apiError, apiSuccess } from "@/lib/api/response";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { computeNGain } from "@/lib/domain/ngain";
import { RESEARCH_CONFIG } from "@/lib/config/research";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ sid: string }> }
) {
  const ctx = await getAuthContext();
  if (!ctx) {
    return apiError(401, "UNAUTHORIZED", "Silakan masuk terlebih dahulu.");
  }

  const { sid } = await context.params;
  const admin = createSupabaseAdminClient();

  const { data: session } = await admin
    .from("test_sessions")
    .select(
      "id, student_id, module_id, type, form, status, score, submitted_at, modules(title)"
    )
    .eq("id", sid)
    .maybeSingle();

  if (!session || session.student_id !== ctx.userId) {
    return apiError(404, "NOT_FOUND", "Hasil tes tidak ditemukan.");
  }

  if (session.status !== "submitted") {
    return apiError(409, "CONFLICT", "Tes ini belum dikumpulkan.");
  }

  const [{ data: questions }, { data: attempts }] = await Promise.all([
    admin
      .from("questions")
      .select(
        "id, stem, explanation, indicator_id, science_indicators(code, name)"
      )
      .eq("module_id", session.module_id)
      .eq("purpose", "test")
      .eq("form", session.form)
      .order("created_at", { ascending: true }),
    admin
      .from("attempts")
      .select("question_id, is_correct")
      .eq("test_session_id", sid),
  ]);

  const attemptMap = new Map(
    (attempts ?? []).map((a) => [a.question_id, Boolean(a.is_correct)])
  );

  // Compute indicator breakdown
  const indStats = new Map<
    string,
    { code: string; name: string; correct: number; total: number }
  >();
  for (const q of questions ?? []) {
    const ind = q.science_indicators as unknown as {
      code: string;
      name: string;
    };
    const cur = indStats.get(ind.code) ?? {
      code: ind.code,
      name: ind.name,
      correct: 0,
      total: 0,
    };
    cur.total += 1;
    if (attemptMap.get(q.id)) cur.correct += 1;
    indStats.set(ind.code, cur);
  }

  const perIndicator = [...indStats.values()].map((s) => ({
    code: s.code,
    name: s.name,
    correct: s.correct,
    total: s.total,
    pct_correct: s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0,
  }));

  let vsPretest: {
    pretest_score: number;
    posttest_score: number;
    n_gain: number | null;
    category: string;
  } | null = null;

  if (session.type === "posttest") {
    const { data: pre } = await admin
      .from("test_sessions")
      .select("score")
      .eq("student_id", ctx.userId)
      .eq("module_id", session.module_id)
      .eq("type", "pretest")
      .eq("status", "submitted")
      .maybeSingle();

    if (pre && typeof pre.score === "number" && typeof session.score === "number") {
      const ng = computeNGain(pre.score, session.score);
      vsPretest = {
        pretest_score: pre.score,
        posttest_score: session.score,
        n_gain: ng.nGain,
        category: ng.category,
      };
    }
  }

  // Policy: hold test explanation until all students in cohort finish (Section 13.2 PDF)
  let showExplanation = !RESEARCH_CONFIG.assessment.holdTestExplanationUntilAllFinish;
  if (!showExplanation && ctx.cohortId) {
    const [{ count: cohortTotal }, { count: submittedCount }] = await Promise.all([
      admin
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("cohort_id", ctx.cohortId)
        .eq("role", "student"),
      admin
        .from("test_sessions")
        .select("id, profiles!inner(cohort_id)", { count: "exact", head: true })
        .eq("module_id", session.module_id)
        .eq("type", session.type)
        .eq("status", "submitted")
        .eq("profiles.cohort_id", ctx.cohortId),
    ]);
    if (
      typeof cohortTotal === "number" &&
      cohortTotal > 0 &&
      submittedCount === cohortTotal
    ) {
      showExplanation = true;
    }
  }

  const modObj = session.modules as unknown as { title?: string } | null;

  return apiSuccess({
    session: {
      id: session.id,
      module_id: session.module_id,
      module_title: modObj?.title ?? "Modul",
      type: session.type,
      form: session.form,
      score: session.score ?? 0,
      submitted_at: session.submitted_at,
    },
    per_indicator: perIndicator,
    vs_pretest: vsPretest,
    explanations_released: showExplanation,
    review_items: (questions ?? []).map((q, idx) => ({
      number: idx + 1,
      id: q.id,
      stem: q.stem,
      is_correct: attemptMap.get(q.id) ?? false,
      explanation: showExplanation ? q.explanation : null,
    })),
  });
}
