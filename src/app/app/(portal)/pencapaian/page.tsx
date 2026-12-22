import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { Award, Lock } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function StudentBadgesPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/masuk");

  const admin = createSupabaseAdminClient();
  const [{ data: allBadges }, { data: earned }] = await Promise.all([
    admin.from("badges").select("id, code, name, description").order("code"),
    admin
      .from("student_badges")
      .select("badge_id, earned_at")
      .eq("student_id", ctx.userId),
  ]);

  const earnedMap = new Map(
    (earned ?? []).map((e) => [e.badge_id, e.earned_at])
  );

  const fmt = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--brand-navy)]">
          Rak Lencana Penguasaan
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Lencana diberikan otomatis atas penguasaan indikator literasi sains
          dan ketuntasan modul.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(allBadges ?? []).map((b) => {
          const earnedAt = earnedMap.get(b.id);
          const isEarned = Boolean(earnedAt);

          return (
            <div
              key={b.id}
              className={`rounded-2xl border p-5 shadow-xs ${
                isEarned
                  ? "border-amber-300 bg-gradient-to-br from-amber-50 to-white"
                  : "border-[var(--border-subtle)] bg-white opacity-75"
              }`}
            >
              <div className="flex items-center justify-between">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                    isEarned
                      ? "bg-amber-400 text-slate-950"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {isEarned ? (
                    <Award className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <Lock className="h-5 w-5" aria-hidden="true" />
                  )}
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    isEarned
                      ? "bg-emerald-100 text-emerald-900"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {isEarned ? "Diraih" : "Terkunci"}
                </span>
              </div>

              <h2 className="mt-4 text-base font-bold text-[var(--brand-navy)]">
                {b.name}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                {b.description}
              </p>

              {earnedAt && (
                <p className="mt-3 font-mono text-[11px] text-amber-900">
                  Diraih pada {fmt.format(new Date(earnedAt))}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
