import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/session";
import { StudentShell } from "@/components/student/StudentShell";

export const dynamic = "force-dynamic";

export default async function StudentPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect("/masuk");
  }
  if (ctx.role === "teacher") {
    redirect("/guru");
  }
  if (!ctx.consentAt) {
    redirect("/app/onboarding");
  }

  const accountType =
    ctx.accountType === "teacher" ? "umum" : ctx.accountType;

  return (
    <StudentShell
      fullName={ctx.fullName}
      anonCode={ctx.anonCode}
      accountType={accountType}
      cohortName={ctx.cohort?.name ?? null}
    >
      {children}
    </StudentShell>
  );
}
