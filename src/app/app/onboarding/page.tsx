import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/session";
import { OnboardingForm } from "@/components/auth/OnboardingForm";
import { RESEARCH_CONFIG } from "@/lib/config/research";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect("/masuk?next=/app/onboarding");
  }

  if (ctx.role === "teacher") {
    redirect("/guru");
  }

  if (ctx.consentAt) {
    redirect("/app");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] px-4 py-10">
      <OnboardingForm
        initialName={ctx.fullName}
        anonCode={ctx.anonCode}
        hasCohort={Boolean(ctx.cohortId)}
        consentVersion={RESEARCH_CONFIG.consent.currentVersion}
      />
    </main>
  );
}
