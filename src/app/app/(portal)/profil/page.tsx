import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/session";
import { ProfileClient } from "@/components/student/ProfileClient";

export const dynamic = "force-dynamic";

export default async function StudentProfilePage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/masuk");

  return (
    <ProfileClient
      initialName={ctx.fullName}
      email={ctx.email}
      anonCode={ctx.anonCode}
      cohortName={ctx.cohort?.name ?? null}
      accountType={ctx.accountType}
      consentVersion={ctx.consentVersion}
      consentAt={ctx.consentAt}
    />
  );
}
