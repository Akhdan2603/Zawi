import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { CohortGroupType, StudentAccountType, UserRole } from "@/types/database";

export interface AuthCohortInfo {
  id: string;
  name: string;
  group_type: CohortGroupType;
  is_active: boolean;
}

export interface AuthContext {
  userId: string;
  email: string | null;
  role: UserRole;
  fullName: string;
  anonCode: string;
  cohortId: string | null;
  cohort: AuthCohortInfo | null;
  accountType: StudentAccountType | "teacher";
  consentAt: string | null;
  consentVersion: string | null;
}

export function resolveAccountType(
  role: UserRole,
  cohort: AuthCohortInfo | null
): StudentAccountType | "teacher" {
  if (role === "teacher") return "teacher";
  if (!cohort) return "umum";
  return cohort.group_type === "control" ? "kontrol" : "eksperimen";
}

/**
 * Mengambil konteks pengguna terautentikasi di server.
 * Catatan: tidak pernah mengekspos `join_code` ke siswa.
 */
export async function getAuthContext(): Promise<AuthContext | null> {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return null;
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return null;
  }

  const admin = createSupabaseAdminClient();
  let { data: profile } = await admin
    .from("profiles")
    .select(
      "id, role, cohort_id, full_name, anon_code, consent_at, consent_version"
    )
    .eq("id", user.id)
    .maybeSingle();

  // Safety fallback if trigger hadn't run (e.g., pre-existing auth user)
  if (!profile) {
    const anonCode = `S-${user.id.replace(/-/g, "").slice(0, 8).toUpperCase()}`;
    const { data: inserted } = await admin
      .from("profiles")
      .insert({
        id: user.id,
        role: "student",
        full_name:
          (user.user_metadata?.full_name as string | undefined) ||
          (user.user_metadata?.name as string | undefined) ||
          "",
        anon_code: anonCode,
      })
      .select(
        "id, role, cohort_id, full_name, anon_code, consent_at, consent_version"
      )
      .single();
    profile = inserted;
  }

  if (!profile) {
    return null;
  }

  let cohort: AuthCohortInfo | null = null;
  if (profile.cohort_id) {
    const { data: cohortRow } = await admin
      .from("cohorts")
      .select("id, name, group_type, is_active")
      .eq("id", profile.cohort_id)
      .maybeSingle();
    if (cohortRow) {
      cohort = cohortRow as AuthCohortInfo;
    }
  }

  const role = profile.role as UserRole;
  return {
    userId: profile.id,
    email: user.email ?? null,
    role,
    fullName: profile.full_name,
    anonCode: profile.anon_code,
    cohortId: profile.cohort_id,
    cohort,
    accountType: resolveAccountType(role, cohort),
    consentAt: profile.consent_at,
    consentVersion: profile.consent_version,
  };
}
