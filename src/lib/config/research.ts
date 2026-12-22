/**
 * Konfigurasi Parameter Penelitian & Sistem
 *
 * Seluruh parameter di bawah ini berasal dari bagian berstatus [ASUMSI] pada
 * docs/Arsitektur_Website_Pembelajaran_Usaha_Energi (1).pdf.
 * Nilai bersifat dapat dikonfigurasi tanpa mengubah struktur kode inti.
 */

export const RESEARCH_CONFIG = {
  // Persetujuan penggunaan data (UU No. 27 Tahun 2022)
  consent: {
    currentVersion: process.env.NEXT_PUBLIC_CONSENT_VERSION || 'v1.0-2026-12',
  },

  // Aturan XP & Level [ASUMSI - Bagian 9.3 PDF]
  gamification: {
    hintFactors: {
      0: 1.0,
      1: 0.75,
      2: 0.5,
      3: 0.25,
    } as Record<number, number>,
    attemptFactors: {
      1: 1.0,
      2: 0.5,
      3: 0.25,
    } as Record<number, number>,
    minQuestionXpOnFirstCorrect: 1,
    materialCompletionXp: Number(process.env.NEXT_PUBLIC_MATERIAL_XP ?? 10),
    missionBonusMinScorePct: Number(process.env.NEXT_PUBLIC_MISSION_BONUS_MIN_PCT ?? 70),
    levelDivisor: 50, // Level = floor(sqrt(total_xp / 50)) + 1
    masteryBadgeMinCorrectPct: 80,
    masteryBadgeMaxHints: 1,
    masteryBadgeMinQuestions: 5,
    learnFromMistakesMinCount: 5,
    leaderboardEnabledByDefault: false,
  },

  // Waktu tinggal minimum sebelum materi dapat ditandai selesai (detik) [ASUMSI - Bagian 9.2/9.5]
  learning: {
    minMaterialDwellSeconds: Number(process.env.MIN_MATERIAL_DWELL_SECONDS ?? 15),
    allowedEmbedDomains: [
      'phet.colorado.edu',
      'www.youtube.com',
      'youtube.com',
      'www.youtube-nocookie.com',
      'youtu.be',
    ],
  },

  // Chatbot AI Socratic & Kuota Free Tier [ASUMSI - Bagian 10.3 & 10.6 PDF]
  chatbot: {
    maxInputChars: Number(process.env.CHATBOT_MAX_INPUT_CHARS ?? 500),
    maxOutputTokens: Number(process.env.CHATBOT_MAX_OUTPUT_TOKENS ?? 400),
    temperature: 0.3,
    timeoutMs: 20_000,
    historyMessageLimit: Number(process.env.CHATBOT_HISTORY_LIMIT ?? 6),
    ragSnippetMaxChars: Number(process.env.CHATBOT_RAG_SNIPPET_CHARS ?? 1200),
    ragMaxSnippets: 2,
    ftsLanguageConfig: (process.env.PG_FTS_CONFIG || 'simple') as 'simple' | 'indonesian',
    // Kuota dinamis harian per siswa [REKOMENDASI - Tabel 30 PDF]
    dailyGlobalTurnBudget: Number(process.env.CHATBOT_DAILY_TURN_BUDGET ?? 120),
    dailyPerStudentFloor: Number(process.env.CHATBOT_DAILY_FLOOR ?? 2),
    dailyPerStudentCap: Number(process.env.CHATBOT_DAILY_CAP ?? 20),
    estimatedActiveStudentsFallback: Number(process.env.CHATBOT_ESTIMATED_ACTIVE_STUDENTS ?? 35),
    // Provider settings (Groq primary, Gemini disabled by default)
    groqModelPrimary: process.env.GROQ_MODEL_PRIMARY || 'llama-3.3-70b-versatile',
    groqModelLight: process.env.GROQ_MODEL_LIGHT || 'llama-3.1-8b-instant',
    enableGeminiFallback: process.env.ENABLE_GEMINI_FALLBACK === 'true',
    geminiModel: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
  },

  // Rate limiting per endpoint (permintaan per jendela) [ASUMSI]
  rateLimits: {
    cohortJoin: { maxRequests: 5, windowSeconds: 300 },
    chatMessage: { maxRequests: 10, windowSeconds: 60 },
    questionAttempt: { maxRequests: 30, windowSeconds: 60 },
    questionHint: { maxRequests: 20, windowSeconds: 60 },
  },

  // Kebijakan asesmen [REKOMENDASI - Bagian 8.6 & 13.2 PDF]
  assessment: {
    holdTestExplanationUntilAllFinish:
      process.env.NEXT_PUBLIC_HOLD_TEST_EXPLANATION !== 'false',
  },
} as const;
