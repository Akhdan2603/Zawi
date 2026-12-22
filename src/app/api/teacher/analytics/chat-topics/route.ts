import { NextRequest } from "next/server";
import { apiSuccess } from "@/lib/api/response";
import { requireTeacherApi } from "@/lib/auth/teacher-guard";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { scrubPersonalData } from "@/lib/ai/scrubber";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const guard = await requireTeacherApi();
  if (!guard.ok) return guard.response;

  const moduleId = req.nextUrl.searchParams.get("module_id");
  const admin = createSupabaseAdminClient();

  let query = admin
    .from("chat_messages")
    .select("topic_tag, content, chat_sessions!inner(module_id)")
    .eq("role", "user")
    .order("created_at", { ascending: false })
    .limit(500);

  if (moduleId) {
    query = query.eq("chat_sessions.module_id", moduleId);
  }

  const { data } = await query;
  const topicMap = new Map<
    string,
    { topic_tag: string; count: number; samples: string[] }
  >();

  for (const row of data ?? []) {
    const tag = row.topic_tag || "konsep_usaha_energi";
    const cur: { topic_tag: string; count: number; samples: string[] } =
      topicMap.get(tag) ?? { topic_tag: tag, count: 0, samples: [] };
    cur.count += 1;
    if (cur.samples.length < 3) {
      // Extra scrub safeguard before displaying sample to teacher
      cur.samples.push(scrubPersonalData(row.content ?? "").cleaned);
    }
    topicMap.set(tag, cur);
  }

  const topics = [...topicMap.values()].sort((a, b) => b.count - a.count);
  return apiSuccess({ topics });
}
