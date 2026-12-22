import { apiError, apiSuccess } from "@/lib/api/response";
import { requireTeacherApi } from "@/lib/auth/teacher-guard";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { computeLevelFromXp } from "@/lib/domain/gamification";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const guard = await requireTeacherApi();
  if (!guard.ok) return guard.response;

  const { id } = await context.params;
  const admin = createSupabaseAdminClient();

  const { data: students, error } = await admin
    .from("profiles")
    .select("id, anon_code, full_name, consent_at, created_at")
    .eq("cohort_id", id)
    .eq("role", "student")
    .order("full_name", { ascending: true });

  if (error) {
    return apiError(500, "INTERNAL_ERROR", "Gagal mengambil daftar siswa.");
  }

  const studentIds = (students ?? []).map((s) => s.id);
  const [{ data: xpRows }, { data: testRows }] = await Promise.all([
    studentIds.length > 0
      ? admin
          .from("xp_transactions")
          .select("student_id, xp")
          .in("student_id", studentIds)
      : Promise.resolve({ data: [] }),
    studentIds.length > 0
      ? admin
          .from("test_sessions")
          .select("student_id, status")
          .in("student_id", studentIds)
          .eq("status", "submitted")
      : Promise.resolve({ data: [] }),
  ]);

  const xpMap = new Map<string, number>();
  for (const r of xpRows ?? []) {
    xpMap.set(r.student_id, (xpMap.get(r.student_id) ?? 0) + (r.xp ?? 0));
  }

  const testCountMap = new Map<string, number>();
  for (const t of testRows ?? []) {
    testCountMap.set(t.student_id, (testCountMap.get(t.student_id) ?? 0) + 1);
  }

  return apiSuccess({
    students: (students ?? []).map((s) => {
      const xp = xpMap.get(s.id) ?? 0;
      return {
        id: s.id,
        anon_code: s.anon_code,
        full_name: s.full_name,
        xp,
        level: computeLevelFromXp(xp),
        tests_submitted: testCountMap.get(s.id) ?? 0,
      };
    }),
  });
}
