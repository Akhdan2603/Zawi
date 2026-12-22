import { RESEARCH_CONFIG } from "@/lib/config/research";

export interface LlmMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface LlmCallResult {
  ok: boolean;
  provider: "groq" | "gemini";
  content: string;
  tokensIn: number;
  tokensOut: number;
  errorReason?: string;
}

async function callGroq(
  messages: LlmMessage[],
  usePrimaryModel: boolean
): Promise<LlmCallResult> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return {
      ok: false,
      provider: "groq",
      content: "",
      tokensIn: 0,
      tokensOut: 0,
      errorReason: "GROQ_API_KEY belum dikonfigurasi.",
    };
  }

  const model = usePrimaryModel
    ? RESEARCH_CONFIG.chatbot.groqModelPrimary
    : RESEARCH_CONFIG.chatbot.groqModelLight;

  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    RESEARCH_CONFIG.chatbot.timeoutMs
  );

  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        max_tokens: RESEARCH_CONFIG.chatbot.maxOutputTokens,
        temperature: RESEARCH_CONFIG.chatbot.temperature,
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      return {
        ok: false,
        provider: "groq",
        content: "",
        tokensIn: 0,
        tokensOut: 0,
        errorReason: `Groq HTTP ${res.status}`,
      };
    }

    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content ?? "";
    const tokensIn = Number(data?.usage?.prompt_tokens ?? 0);
    const tokensOut = Number(data?.usage?.completion_tokens ?? 0);

    if (!content.trim()) {
      return {
        ok: false,
        provider: "groq",
        content: "",
        tokensIn,
        tokensOut,
        errorReason: "Respons Groq kosong.",
      };
    }

    return {
      ok: true,
      provider: "groq",
      content: content.trim(),
      tokensIn,
      tokensOut,
    };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === "AbortError";
    return {
      ok: false,
      provider: "groq",
      content: "",
      tokensIn: 0,
      tokensOut: 0,
      errorReason: isTimeout ? "Timeout 20 detik terlampaui." : "Gagal menghubungi Groq.",
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function callGeminiFallback(
  messages: LlmMessage[]
): Promise<LlmCallResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!RESEARCH_CONFIG.chatbot.enableGeminiFallback || !apiKey) {
    return {
      ok: false,
      provider: "gemini",
      content: "",
      tokensIn: 0,
      tokensOut: 0,
      errorReason: "Gemini cadangan dinonaktifkan.",
    };
  }

  const systemMsg = messages.find((m) => m.role === "system")?.content ?? "";
  const contents = messages
    .filter((m) => m.role !== "system")
    .map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    RESEARCH_CONFIG.chatbot.timeoutMs
  );

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${RESEARCH_CONFIG.chatbot.geminiModel}:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemMsg }] },
        contents,
        generationConfig: {
          maxOutputTokens: RESEARCH_CONFIG.chatbot.maxOutputTokens,
          temperature: RESEARCH_CONFIG.chatbot.temperature,
        },
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      return {
        ok: false,
        provider: "gemini",
        content: "",
        tokensIn: 0,
        tokensOut: 0,
        errorReason: `Gemini HTTP ${res.status}`,
      };
    }

    const data = await res.json();
    const content = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    const tokensIn = Number(data?.usageMetadata?.promptTokenCount ?? 0);
    const tokensOut = Number(data?.usageMetadata?.candidatesTokenCount ?? 0);

    return {
      ok: Boolean(content.trim()),
      provider: "gemini",
      content: content.trim(),
      tokensIn,
      tokensOut,
      errorReason: content.trim() ? undefined : "Respons Gemini kosong.",
    };
  } catch {
    return {
      ok: false,
      provider: "gemini",
      content: "",
      tokensIn: 0,
      tokensOut: 0,
      errorReason: "Gagal menghubungi Gemini cadangan.",
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function generateSocraticCompletion(
  messages: LlmMessage[],
  usePrimaryModel: boolean
): Promise<LlmCallResult> {
  const groqResult = await callGroq(messages, usePrimaryModel);
  if (groqResult.ok) return groqResult;

  if (RESEARCH_CONFIG.chatbot.enableGeminiFallback) {
    const gemResult = await callGeminiFallback(messages);
    if (gemResult.ok) return gemResult;
  }

  return groqResult;
}
