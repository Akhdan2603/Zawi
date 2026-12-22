import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { RESEARCH_CONFIG } from "@/lib/config/research";

/**
 * RAG Ringan berbasis PostgreSQL Full-Text Search (Bagian 10.4 & Lampiran C PDF).
 * Mengambil maksimal 2 potongan materi paling relevan dalam modul aktif
 * (termasuk basis pengetahuan khusus bertanda is_visible = false).
 */
export async function retrieveModuleContextSnippets(
  moduleId: string,
  userQuery: string
): Promise<string[]> {
  const admin = createSupabaseAdminClient();
  const maxSnippets = RESEARCH_CONFIG.chatbot.ragMaxSnippets;
  const maxChars = RESEARCH_CONFIG.chatbot.ragSnippetMaxChars;

  const { data: ftsRows, error } = await admin.rpc(
    "fn_search_module_materials",
    {
      p_module_id: moduleId,
      p_query: userQuery,
      p_limit: maxSnippets,
    }
  );

  if (!error && Array.isArray(ftsRows) && ftsRows.length > 0) {
    return ftsRows.map(
      (r: { title: string; snippet: string }) =>
        `[${r.title}]\n${String(r.snippet ?? "").slice(0, maxChars)}`
    );
  }

  // Fallback: fetch hidden chatbot knowledge base material + first text material of module
  const { data: fallbackRows } = await admin
    .from("materials")
    .select("title, content, is_visible")
    .eq("module_id", moduleId)
    .in("type", ["text"])
    .order("is_visible", { ascending: true })
    .order("order_no", { ascending: true })
    .limit(maxSnippets);

  return (fallbackRows ?? []).map(
    (r) => `[${r.title}]\n${String(r.content ?? "").slice(0, maxChars)}`
  );
}
