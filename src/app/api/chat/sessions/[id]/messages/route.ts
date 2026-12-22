import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiSuccess } from "@/lib/api/response";
import { getAuthContext } from "@/lib/auth/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { RESEARCH_CONFIG } from "@/lib/config/research";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { scrubPersonalData } from "@/lib/ai/scrubber";
import { evaluateTopicGuard } from "@/lib/ai/topic-guard";
import { getStudentDailyQuotaStatus } from "@/lib/ai/quota";
import { retrieveModuleContextSnippets } from "@/lib/ai/rag";
import { buildSocraticSystemPrompt } from "@/lib/ai/prompt-builder";
import { generateSocraticCompletion } from "@/lib/ai/provider";
import { filterChatbotOutput } from "@/lib/ai/output-filter";

export const dynamic = "force-dynamic";

const sendMessageSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Pesan tidak boleh kosong.")
    .max(
      RESEARCH_CONFIG.chatbot.maxInputChars,
      `Pesan maksimal ${RESEARCH_CONFIG.chatbot.maxInputChars} karakter.`
    ),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthContext();
  if (!ctx) {
    return apiError(401, "UNAUTHORIZED", "Silakan masuk terlebih dahulu.");
  }

  const { id: sessionId } = await context.params;
  const admin = createSupabaseAdminClient();

  const { data: session } = await admin
    .from("chat_sessions")
    .select("id, student_id, module_id, question_id")
    .eq("id", sessionId)
    .maybeSingle();

  if (!session || session.student_id !== ctx.userId) {
    return apiError(404, "NOT_FOUND", "Sesi chat tidak ditemukan.");
  }

  const { data: messages } = await admin
    .from("chat_messages")
    .select("id, role, content, provider, created_at")
    .eq("session_id", sessionId)
    .order("created_at", { ascending: true });

  return apiSuccess({ messages: messages ?? [] });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await getAuthContext();
  if (!ctx) {
    return apiError(401, "UNAUTHORIZED", "Silakan masuk terlebih dahulu.");
  }
  if (ctx.accountType === "kontrol") {
    return apiError(403, "FORBIDDEN", "Akun kelas kontrol tidak memiliki akses chatbot.");
  }

  const { id: sessionId } = await context.params;
  const admin = createSupabaseAdminClient();

  // Step 1a: Verify session ownership and ensure NO active test session (FR-CHT-07)
  const [{ data: session }, { data: activeTest }] = await Promise.all([
    admin
      .from("chat_sessions")
      .select("id, student_id, module_id, question_id, modules(title)")
      .eq("id", sessionId)
      .maybeSingle(),
    admin
      .from("test_sessions")
      .select("id")
      .eq("student_id", ctx.userId)
      .eq("status", "in_progress")
      .limit(1)
      .maybeSingle(),
  ]);

  if (!session || session.student_id !== ctx.userId) {
    return apiError(404, "NOT_FOUND", "Sesi chat tidak ditemukan.");
  }

  if (activeTest) {
    return apiError(
      403,
      "FORBIDDEN",
      "Chatbot dinonaktifkan selama sesi tes berlangsung."
    );
  }

  // Step 1b: Rate limit & length validation
  const rate = await checkRateLimit({
    key: ctx.userId,
    action: "chat_message",
    maxRequests: RESEARCH_CONFIG.rateLimits.chatMessage.maxRequests,
    windowSeconds: RESEARCH_CONFIG.rateLimits.chatMessage.windowSeconds,
  });

  if (!rate.allowed) {
    return apiError(
      429,
      "RATE_LIMITED",
      `Terlalu banyak pesan dalam 1 menit. Tunggu ${rate.retryAfterSeconds} detik.`
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError(400, "BAD_REQUEST", "Body JSON tidak valid.");
  }

  const parsed = sendMessageSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      400,
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Pesan tidak valid."
    );
  }

  // Step 2: Scrub personal data BEFORE storing or calling LLM
  const { cleaned, hadPii } = scrubPersonalData(
    parsed.data.content,
    ctx.fullName
  );

  // Step 3: Topic guard & prompt injection / crisis detection
  const guard = evaluateTopicGuard(cleaned, Boolean(session.question_id));

  // Fetch active question (if any) & opened hints (never include keys in prompt!)
  let activeQuestionStem: string | null = null;
  let activeNumericAnswer: number | null = null;
  let activeCorrectLabel: string | null = null;
  let activeCorrectText: string | null = null;
  let openedHintsText: string[] = [];

  if (session.question_id) {
    const [{ data: q }, { data: hintRows }, { data: openedEvents }] =
      await Promise.all([
        admin
          .from("questions")
          .select(
            "id, purpose, stem, answer_type, numeric_answer, question_options(label, option_text, is_correct)"
          )
          .eq("id", session.question_id)
          .maybeSingle(),
        admin
          .from("question_hints")
          .select("level, hint_text")
          .eq("question_id", session.question_id)
          .order("level", { ascending: true }),
        admin
          .from("app_events")
          .select("payload")
          .eq("type", "hint_opened")
          .contains("payload", {
            student_id: ctx.userId,
            question_id: session.question_id,
          }),
      ]);

    if (q && q.purpose !== "test") {
      activeQuestionStem = q.stem;
      activeNumericAnswer = q.numeric_answer;
      const correctOpt = (q.question_options ?? []).find((o) => o.is_correct);
      activeCorrectLabel = correctOpt?.label ?? null;
      activeCorrectText = correctOpt?.option_text ?? null;

      const openedLevels = new Set(
        (openedEvents ?? []).map((ev) =>
          Number((ev.payload as { level?: number })?.level)
        )
      );
      openedHintsText = (hintRows ?? [])
        .filter((h) => openedLevels.has(h.level))
        .map((h) => h.hint_text);
    }
  }

  // Handle local guard refusals / crisis / clarification without burning LLM quota
  if (guard.kind !== "allow") {
    if (guard.kind === "crisis") {
      await admin.from("app_events").insert({
        level: "warn",
        type: "chat_crisis_signal",
        payload: { anon_code: ctx.anonCode, session_id: sessionId },
      });
    }

    const reply = hadPii
      ? `${guard.reply}\n\n(Pengingat privasi: jangan bagikan nama lengkap, email, atau nomor telepon di chat.)`
      : guard.reply;

    await admin.from("chat_messages").insert([
      {
        session_id: sessionId,
        role: "user",
        content: cleaned,
        topic_tag: guard.topicTag,
        tokens_in: 0,
        tokens_out: 0,
        provider: "hint_only",
      },
      {
        session_id: sessionId,
        role: "assistant",
        content: reply,
        topic_tag: guard.topicTag,
        tokens_in: 0,
        tokens_out: 0,
        provider: "hint_only",
      },
    ]);

    const accountType =
      ctx.accountType === "teacher" ? "umum" : ctx.accountType;
    const quotaAfter = await getStudentDailyQuotaStatus(ctx.userId, accountType);

    return apiSuccess({
      reply,
      remaining_quota: quotaAfter.remaining,
      mode: quotaAfter.mode,
      topic_tag: guard.topicTag,
    });
  }

  // Check daily quota before calling LLM; fallback gracefully to hint_only (FR-CHT-08)
  const accountType = ctx.accountType === "teacher" ? "umum" : ctx.accountType;
  const quota = await getStudentDailyQuotaStatus(ctx.userId, accountType);

  if (quota.mode === "hint_only") {
    const fallbackReply =
      openedHintsText.length > 0
        ? `Kuota AI harian telah tercapai. Gunakan petunjuk tertulis berikut:\n${openedHintsText
            .map((h, i) => `• Petunjuk ${i + 1}: ${h}`)
            .join("\n")}\n\nAtau buka kembali tombol "Petunjuk" pada soal misi untuk melihat langkah berikutnya.`
        : "Kuota AI harian telah tercapai. Sistem beralih ke mode petunjuk tertulis—silakan buka petunjuk bertahap L1–L3 pada soal atau baca ringkasan rumus pada materi modul.";

    await admin.from("chat_messages").insert([
      {
        session_id: sessionId,
        role: "user",
        content: cleaned,
        topic_tag: guard.topicTag,
        tokens_in: 0,
        tokens_out: 0,
        provider: "hint_only",
      },
      {
        session_id: sessionId,
        role: "assistant",
        content: fallbackReply,
        topic_tag: guard.topicTag,
        tokens_in: 0,
        tokens_out: 0,
        provider: "hint_only",
      },
    ]);

    return apiSuccess({
      reply: fallbackReply,
      remaining_quota: 0,
      mode: "hint_only",
      topic_tag: guard.topicTag,
    });
  }

  // Step 4 & 5: Lightweight PostgreSQL FTS RAG + Socratic System Prompt (NO KEYS!)
  const modObj = session.modules as unknown as { title?: string } | null;
  const [snippets, { data: historyRows }] = await Promise.all([
    retrieveModuleContextSnippets(session.module_id, cleaned),
    admin
      .from("chat_messages")
      .select("role, content")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: false })
      .limit(RESEARCH_CONFIG.chatbot.historyMessageLimit),
  ]);

  const systemPrompt = buildSocraticSystemPrompt({
    moduleTitle: modObj?.title ?? "Usaha dan Energi",
    activeQuestionStem,
    openedHints: openedHintsText,
    materialSnippets: snippets,
  });

  const history = (historyRows ?? [])
    .slice()
    .reverse()
    .map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    }));

  // Step 6: Call Groq (or feature-flagged Gemini)
  const llmResult = await generateSocraticCompletion(
    [
      { role: "system", content: systemPrompt },
      ...history,
      { role: "user", content: cleaned },
    ],
    Boolean(session.question_id)
  );

  if (!llmResult.ok) {
    await admin.from("app_events").insert({
      level: "warn",
      type: "ai_provider_fallback",
      payload: {
        provider: llmResult.provider,
        reason: llmResult.errorReason ?? "unknown",
        anon_code: ctx.anonCode,
      },
    });

    const fallbackMsg =
      openedHintsText.length > 0
        ? `Asisten AI sedang sibuk sementara. Berikut petunjuk tertulis yang bisa kamu gunakan:\n${openedHintsText
            .map((h, i) => `• L${i + 1}: ${h}`)
            .join("\n")}`
        : "Asisten AI sedang sibuk atau belum terhubung. Gunakan petunjuk tertulis L1–L3 pada soal atau ringkasan rumus materi terlebih dahulu ya.";

    await admin.from("chat_messages").insert([
      {
        session_id: sessionId,
        role: "user",
        content: cleaned,
        topic_tag: guard.topicTag,
        tokens_in: 0,
        tokens_out: 0,
        provider: "hint_only",
      },
      {
        session_id: sessionId,
        role: "assistant",
        content: fallbackMsg,
        topic_tag: guard.topicTag,
        tokens_in: 0,
        tokens_out: 0,
        provider: "hint_only",
      },
    ]);

    return apiSuccess({
      reply: fallbackMsg,
      remaining_quota: quota.remaining,
      mode: "hint_only",
      topic_tag: guard.topicTag,
    });
  }

  // Step 7: Output filter against answer leakage & inaccurate equations
  const filtered = filterChatbotOutput({
    reply: llmResult.content,
    activeNumericAnswer,
    activeCorrectOptionLabel: activeCorrectLabel,
    activeCorrectOptionText: activeCorrectText,
  });

  const finalReply = hadPii
    ? `${filtered.filteredReply}\n\n(Catatan privasi: data pribadi telah disembunyikan otomatis. Hindari menulis nama/email/nomor HP di chat.)`
    : filtered.filteredReply;

  // Step 8: Persist scrubbed messages & update daily usage aggregate
  const todayStr = new Date().toISOString().slice(0, 10);
  const totalTokens = llmResult.tokensIn + llmResult.tokensOut;

  const { data: existingUsage } = await admin
    .from("ai_usage_daily")
    .select("requests, tokens_total")
    .eq("day", todayStr)
    .eq("provider", llmResult.provider)
    .maybeSingle();

  await Promise.all([
    admin.from("chat_messages").insert([
      {
        session_id: sessionId,
        role: "user",
        content: cleaned,
        topic_tag: guard.topicTag,
        tokens_in: llmResult.tokensIn,
        tokens_out: 0,
        provider: llmResult.provider,
      },
      {
        session_id: sessionId,
        role: "assistant",
        content: finalReply,
        topic_tag: guard.topicTag,
        tokens_in: 0,
        tokens_out: llmResult.tokensOut,
        provider: llmResult.provider,
      },
    ]),
    admin.from("ai_usage_daily").upsert(
      {
        day: todayStr,
        provider: llmResult.provider,
        requests: (existingUsage?.requests ?? 0) + 1,
        tokens_total: (existingUsage?.tokens_total ?? 0) + totalTokens,
      },
      { onConflict: "day,provider" }
    ),
  ]);

  return apiSuccess({
    reply: finalReply,
    remaining_quota: Math.max(0, quota.remaining - 1),
    mode: Math.max(0, quota.remaining - 1) > 0 ? "ai" : "hint_only",
    topic_tag: guard.topicTag,
  });
}
