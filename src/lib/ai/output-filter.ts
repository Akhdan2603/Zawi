/**
 * Filter keluaran LLM (Langkah 7 Pipeline Chatbot, Bagian 10.3 PDF):
 * 1. Mencegah kebocoran jawaban akhir soal aktif (numerik maupun label opsi).
 * 2. Memberi sinyal peringatan jika muncul rumusan yang berisiko keliru
 *    (misal menyamakan W = delta Ek = -delta Ep tanpa syarat).
 */
export function filterChatbotOutput(params: {
  reply: string;
  activeNumericAnswer?: number | null;
  activeCorrectOptionText?: string | null;
  activeCorrectOptionLabel?: string | null;
}): { filteredReply: string; blockedLeak: boolean; warningAdded: boolean } {
  let text = params.reply.trim();
  let blockedLeak = false;
  let warningAdded = false;

  // Check explicit option leak patterns like "jawabannya adalah B" or "opsi B benar"
  if (params.activeCorrectOptionLabel) {
    const lbl = params.activeCorrectOptionLabel.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );
    const leakPattern = new RegExp(
      `\\b(?:jawaban(?:nya)?(?:\\s+yang\\s+benar)?|opsi|pilihan)\\s*(?:adalah|:|=)?\\s*${lbl}\\b`,
      "i"
    );
    if (leakPattern.test(text)) {
      blockedLeak = true;
    }
  }

  // Check if assistant states the exact numeric answer as a conclusion
  if (
    params.activeNumericAnswer !== null &&
    params.activeNumericAnswer !== undefined
  ) {
    const numStr = String(params.activeNumericAnswer);
    const escapedNum = numStr.replace(".", "[.,]");
    const numConclusionPattern = new RegExp(
      `(?:hasil(?:nya)?|jawaban(?:nya)?|nilai(?:nya)?|sama\\s+dengan|=)\\s*${escapedNum}(?:\\s*(?:j|joule|%|kali|m|m\\/s))?\\b`,
      "i"
    );
    if (numConclusionPattern.test(text)) {
      blockedLeak = true;
    }
  }

  if (blockedLeak) {
    text =
      "Mari kita temukan jawabannya langkah demi langkah! Coba tuliskan dulu rumus apa yang sesuai dengan kondisi soal ini, lalu substitusi angka yang diketahui. Langkah pertama apa yang menurutmu perlu dihitung?";
  }

  // Physics accuracy guard: warn if LLM writes W = delta Ek = -delta Ep without condition
  if (
    /w\s*=\s*(?:Δ|delta\s*)?e_?k\s*=\s*-\s*(?:Δ|delta\s*)?e_?p/i.test(text)
  ) {
    warningAdded = true;
    text +=
      "\n\n(Catatan fisika: hubungan ΔEk = -ΔEp hanya berlaku jika tidak ada gaya non-konservatif seperti gesekan yang bekerja.)";
  }

  return { filteredReply: text, blockedLeak, warningAdded };
}
