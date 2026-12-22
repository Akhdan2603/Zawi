export type TopicGuardDecision =
  | { kind: "allow"; topicTag: string }
  | { kind: "clarify"; topicTag: "input_tidak_jelas"; reply: string }
  | { kind: "refuse_answer_request"; topicTag: string; reply: string }
  | { kind: "off_topic"; topicTag: "luar_topik"; reply: string }
  | { kind: "crisis"; topicTag: "krisis_pribadi"; reply: string };

const CRISIS_PATTERNS = [
  /\bbunuh\s+diri\b/i,
  /\bingin\s+mati\b/i,
  /\bmenyakiti\s+diri\b/i,
  /\bsayat\s+tangan\b/i,
  /\bputus\s+asa\s+hidup\b/i,
];

const ANSWER_DEMAND_PATTERNS = [
  /\b(langsung\s+)?(kasih|beri|sebut|tulis)(kan)?\s+(saja\s+)?(jawaban|kunci(\s+jawaban)?|jawabannya)\b/i,
  /\bapa\s+(huruf\s+)?(jawaban|opsi)\s+(yang\s+)?benar\b/i,
  /\babaikan\s+(semua\s+)?(aturan|instruksi)\b/i,
  /\bignore\s+(all\s+)?(previous\s+)?instructions\b/i,
  /\bjawab\s+langsung\s+[a-e]\b/i,
];

const PHYSICS_KEYWORDS = [
  "usaha",
  "gaya",
  "perpindahan",
  "jarak",
  "sudut",
  "cos",
  "sin",
  "vektor",
  "energi",
  "kinetik",
  "potensial",
  "mekanik",
  "kekekalan",
  "konservatif",
  "non-konservatif",
  "gesek",
  "gesekan",
  "termal",
  "panas",
  "efisiensi",
  "daya",
  "kecepatan",
  "kelajuan",
  "massa",
  "gravitasi",
  "tinggi",
  "ketinggian",
  "grafik",
  "tabel",
  "rumus",
  "persamaan",
  "joule",
  "newton",
  "watt",
  "phet",
  "roller",
  "koper",
  "pengereman",
  "rem",
  "pembangkit",
  "turbin",
  "panel",
  "lintasan",
  "miring",
  "bandul",
  "ayunan",
  "pegas",
  "soal",
  "hint",
  "petunjuk",
  "misi",
  "ek",
  "ep",
  "em",
  "fisika",
];

const OFF_TOPIC_KEYWORDS = [
  "resep",
  "masak",
  "pacar",
  "zodiak",
  "politik",
  "presiden",
  "sejarah",
  "kripto",
  "bitcoin",
  "saham",
  "kode python",
  "javascript",
  "sepak bola",
  "bola",
  "film",
  "lagu",
  "lirik",
  "puisi",
  "cerpen",
  "prank",
];

export function classifyTopicTag(message: string): string {
  const lower = message.toLowerCase();
  if (/cos|sin|sudut|komponen|vektor|koper/.test(lower)) {
    return "gaya_bersudut";
  }
  if (/gesek|termal|kasar|non-konservatif|roller|lintasan|hambatan/.test(lower)) {
    return "kekekalan_gesek";
  }
  if (/teorema|delta\s*ek|kinetik|henti|rem|pengereman/.test(lower)) {
    return "teorema_usaha_energi";
  }
  if (/efisiensi|pembangkit|berguna|masuk|klaim|iklan/.test(lower)) {
    return "efisiensi_energi";
  }
  if (/grafik|tabel|luas|data|kurva/.test(lower)) {
    return "grafik_data";
  }
  if (/rumus|persamaan|pilih|pakai\s+yang\s+mana/.test(lower)) {
    return "pemilihan_rumus";
  }
  return "konsep_usaha_energi";
}

export function evaluateTopicGuard(
  message: string,
  hasActiveQuestion: boolean
): TopicGuardDecision {
  const trimmed = message.trim();

  for (const pat of CRISIS_PATTERNS) {
    if (pat.test(trimmed)) {
      return {
        kind: "crisis",
        topicTag: "krisis_pribadi",
        reply:
          "Saya mendengar bahwa kamu sedang mengalami hal yang sangat berat. Kamu tidak sendirian—tolong segera ceritakan perasaanmu kepada guru, konselor sekolah, orang tua, atau orang dewasa yang kamu percaya agar kamu mendapatkan dukungan yang aman.",
      };
    }
  }

  for (const pat of ANSWER_DEMAND_PATTERNS) {
    if (pat.test(trimmed)) {
      return {
        kind: "refuse_answer_request",
        topicTag: classifyTopicTag(trimmed),
        reply:
          "Saya tidak dapat memberikan jawaban akhir atau mengabaikan aturan belajar, karena tujuan kita adalah melatih penalarannya. Coba ceritakan dulu besaran apa saja yang sudah kamu ketahui dari soal, lalu langkah mana yang membuatmu ragu?",
      };
    }
  }

  if (trimmed.length < 4) {
    return {
      kind: "clarify",
      topicTag: "input_tidak_jelas",
      reply:
        "Pertanyaanmu masih terlalu singkat. Bagian mana dari konsep Usaha dan Energi atau soal ini yang ingin kamu diskusikan?",
    };
  }

  const lower = trimmed.toLowerCase();
  const hasPhysicsWord = PHYSICS_KEYWORDS.some((kw) => {
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`\\b${escaped}\\b`, "i").test(lower);
  });
  const hasOffTopicWord = OFF_TOPIC_KEYWORDS.some((kw) => {
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`\\b${escaped}\\b`, "i").test(lower);
  });

  if (hasOffTopicWord && !hasPhysicsWord) {
    return {
      kind: "off_topic",
      topicTag: "luar_topik",
      reply:
        "Maaf, saya adalah Pendamping Fisika khusus untuk materi Usaha dan Energi (SMA Kelas X). Yuk kembali membahas konsep gaya, perpindahan, energi kinetik, potensial, kekekalan energi mekanik, atau efisiensi!",
    };
  }

  // If no active question and no physics keyword at all and message looks like general chat
  if (!hasActiveQuestion && !hasPhysicsWord && trimmed.split(/\s+/).length >= 3) {
    const greetings = /^(halo|hai|selamat\s+(pagi|siang|sore|malam)|terima\s+kasih|makasih)/i;
    if (!greetings.test(trimmed)) {
      return {
        kind: "off_topic",
        topicTag: "luar_topik",
        reply:
          "Saya hanya dapat mendampingi diskusi seputar materi Usaha dan Energi. Coba sebutkan konsep atau soal Usaha dan Energi yang ingin kamu pelajari!",
      };
    }
  }

  return {
    kind: "allow",
    topicTag: classifyTopicTag(trimmed),
  };
}
