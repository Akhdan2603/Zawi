import Link from "next/link";
import { notFound } from "next/navigation";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { computeLevelFromXp } from "@/lib/domain/gamification";

export const dynamic = "force-dynamic";

export default async function TeacherStudentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: studentId } = await params;
  const admin = createSupabaseAdminClient();

  const { data: student } = await admin
    .from("profiles")
    .select(
      "id, anon_code, full_name, cohort_id, consent_at, consent_version, cohorts(name, group_type)"
    )
    .eq("id", studentId)
    .eq("role", "student")
    .maybeSingle();

  if (!student) notFound();

  const [{ data: xpRows }, { data: testSessions }, { data: missionProgs }, { data: attempts }, { data: chatSessions }] =
    await Promise.all([
      admin.from("xp_transactions").select("xp").eq("student_id", studentId),
      admin
        .from("test_sessions")
        .select("id, type, form, status, score, submitted_at, modules(title)")
        .eq("student_id", studentId),
      admin
        .from("mission_progress")
        .select("mission_id, status, best_score, missions(title)")
        .eq("student_id", studentId),
      admin
        .from("attempts")
        .select("id, is_correct, hints_used, attempt_no, created_at, questions(stem, purpose)")
        .eq("student_id", studentId)
        .order("created_at", { ascending: false })
        .limit(20),
      admin.from("chat_sessions").select("id").eq("student_id", studentId),
    ]);

  const chatIds = (chatSessions ?? []).map((s) => s.id);
  const { data: topicRows } =
    chatIds.length > 0
      ? await admin
          .from("chat_messages")
          .select("topic_tag")
          .in("session_id", chatIds)
          .eq("role", "user")
      : { data: [] };

  const topicCounts = new Map<string, number>();
  for (const r of topicRows ?? []) {
    const t = r.topic_tag || "umum";
    topicCounts.set(t, (topicCounts.get(t) ?? 0) + 1);
  }

  const totalXp = (xpRows ?? []).reduce((s, r) => s + (r.xp ?? 0), 0);
  const level = computeLevelFromXp(totalXp);
  const cohortObj = student.cohorts as unknown as {
    name: string;
    group_type: string;
  } | null;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/guru/kelas"
          className="text-sm font-semibold text-[var(--brand-primary)] hover:underline"
        >
          ← Kembali ke Daftar Kelas
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-[var(--brand-navy)]">
          Detail Siswa: {student.full_name || student.anon_code}
        </h1>
        <p className="mt-1 font-mono text-xs text-[var(--text-muted)]">
          Kode Anonim: {student.anon_code} • Kelas: {cohortObj?.name ?? "Umum"} (
          {cohortObj?.group_type ?? "public"}) • Level {level} ({totalXp} XP)
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-[var(--brand-navy)]">
            Status Pretest &amp; Posttest
          </h2>
          {!testSessions || testSessions.length === 0 ? (
            <p className="mt-3 text-sm text-[var(--text-muted)]">
              Belum ada sesi tes.
            </p>
          ) : (
            <ul className="mt-3 space-y-2 text-sm">
              {testSessions.map((t) => {
                const mod = t.modules as unknown as { title?: string } | null;
                return (
                  <li
                    key={t.id}
                    className="flex items-center justify-between rounded-xl bg-[var(--bg-canvas)] px-3.5 py-2.5"
                  >
                    <div>
                      <p className="font-semibold text-[var(--brand-navy)]">
                        {mod?.title ?? "-"} ({t.type.toUpperCase()} Form {t.form})
                      </p>
                    </div>
                    <span className="font-mono font-bold">
                      {t.status === "submitted" ? `${t.score ?? 0}/100` : "Berjalan"}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-[var(--brand-navy)]">
            Ringkasan Topik Chatbot (Anonim)
          </h2>
          {topicCounts.size === 0 ? (
            <p className="mt-3 text-sm text-[var(--text-muted)]">
              Belum ada interaksi chatbot.
            </p>
          ) : (
            <ul className="mt-3 space-y-2 text-sm">
              {[...topicCounts.entries()].map(([tag, count]) => (
                <li
                  key={tag}
                  className="flex items-center justify-between rounded-xl bg-[var(--bg-canvas)] px-3.5 py-2"
                >
                  <code className="font-mono text-xs font-semibold">{tag}</code>
                  <span className="font-mono text-xs font-bold">{count}x</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5 shadow-xs">
        <h2 className="text-base font-bold text-[var(--brand-navy)]">
          Progres Misi &amp; Riwayat Jawaban Terakhir
        </h2>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <div>
            <h3 className="text-xs font-bold uppercase text-[var(--text-muted)]">
              Misi
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs">
              {(missionProgs ?? []).map((mp) => {
                const mis = mp.missions as unknown as { title?: string } | null;
                return (
                  <li
                    key={mp.mission_id}
                    className="flex justify-between rounded-lg bg-[var(--bg-canvas)] px-3 py-2"
                  >
                    <span>{mis?.title ?? "-"}</span>
                    <span className="font-mono font-bold">
                      {mp.status} ({mp.best_score}%)
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase text-[var(--text-muted)]">
              20 Jawaban Terakhir
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs">
              {(attempts ?? []).map((a) => {
                const qObj = a.questions as unknown as {
                  stem?: string;
                  purpose?: string;
                } | null;
                return (
                  <li
                    key={a.id}
                    className="flex items-center justify-between gap-2 rounded-lg bg-[var(--bg-canvas)] px-3 py-2"
                  >
                    <span className="truncate">{qObj?.stem ?? "-"}</span>
                    <span className="shrink-0 font-mono">
                      {a.is_correct ? "Benar" : "Salah"} • H:{a.hints_used}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
