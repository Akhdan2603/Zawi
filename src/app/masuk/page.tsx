import { redirect } from "next/navigation";
import { NavbarPublic } from "@/components/ui/NavbarPublic";
import { FooterPublic } from "@/components/ui/FooterPublic";
import { AuthForm } from "@/components/auth/AuthForm";
import { getAuthContext } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function MasukPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const ctx = await getAuthContext();
  if (ctx) {
    if (ctx.role === "teacher") redirect("/guru");
    if (!ctx.consentAt) redirect("/app/onboarding");
    redirect("/app");
  }

  const params = await searchParams;
  const nextPath = params.next || "/app";

  return (
    <div className="flex min-h-screen flex-col">
      <NavbarPublic />
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-10">
        {params.error && (
          <div className="mb-4 w-full max-w-md rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            Proses autentikasi gagal atau dibatalkan. Silakan coba masuk kembali.
          </div>
        )}
        <AuthForm mode="login" nextPath={nextPath} />
      </main>
      <FooterPublic />
    </div>
  );
}
