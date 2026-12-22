import { redirect } from "next/navigation";
import { NavbarPublic } from "@/components/ui/NavbarPublic";
import { FooterPublic } from "@/components/ui/FooterPublic";
import { AuthForm } from "@/components/auth/AuthForm";
import { getAuthContext } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function DaftarPage() {
  const ctx = await getAuthContext();
  if (ctx) {
    if (ctx.role === "teacher") redirect("/guru");
    if (!ctx.consentAt) redirect("/app/onboarding");
    redirect("/app");
  }

  return (
    <div className="flex min-h-screen flex-col">
      <NavbarPublic />
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-10">
        <AuthForm mode="register" />
      </main>
      <FooterPublic />
    </div>
  );
}
