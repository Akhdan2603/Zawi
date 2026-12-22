import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/app";

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data.user) {
      const admin = createSupabaseAdminClient();
      const { data: profile } = await admin
        .from("profiles")
        .select("role, consent_at")
        .eq("id", data.user.id)
        .maybeSingle();

      if (profile?.role === "teacher") {
        return NextResponse.redirect(`${origin}/guru`);
      }
      if (!profile?.consent_at) {
        return NextResponse.redirect(`${origin}/app/onboarding`);
      }
      const safeNext = next.startsWith("/") ? next : "/app";
      return NextResponse.redirect(`${origin}${safeNext}`);
    }
  }

  return NextResponse.redirect(`${origin}/masuk?error=auth_callback_failed`);
}
