/**
 * Menyaring data pribadi (PII) dari input siswa sebelum dikirim ke penyedia AI
 * maupun disimpan di chat_messages (Langkah 2 Pipeline Chatbot, Bagian 10.3 PDF).
 */
export function scrubPersonalData(
  rawMessage: string,
  studentFullName?: string | null
): { cleaned: string; hadPii: boolean } {
  let cleaned = rawMessage;
  let hadPii = false;

  // 1. Email addresses
  const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
  if (emailRegex.test(cleaned)) {
    hadPii = true;
    cleaned = cleaned.replace(emailRegex, "[email-disembunyikan]");
  }

  // 2. Indonesian phone numbers (+62, 08xx, etc.)
  const phoneRegex = /\b(?:\+?62|0)[\s-]?(?:8\d{1,3})[\s-]?\d{3,4}[\s-]?\d{3,5}\b/g;
  if (phoneRegex.test(cleaned)) {
    hadPii = true;
    cleaned = cleaned.replace(phoneRegex, "[nomor-disembunyikan]");
  }

  // 3. Long numeric IDs (e.g. NIK 16 digit / NISN 10 digit)
  const idRegex = /\b\d{10,16}\b/g;
  if (idRegex.test(cleaned)) {
    hadPii = true;
    cleaned = cleaned.replace(idRegex, "[id-disembunyikan]");
  }

  // 4. Student full name tokens (words >= 3 chars from profile.full_name)
  if (studentFullName && studentFullName.trim().length > 0) {
    const tokens = studentFullName
      .trim()
      .split(/\s+/)
      .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      .filter((t) => t.length >= 3);

    if (tokens.length > 0) {
      const namePattern = new RegExp(`\\b(?:${tokens.join("|")})\\b`, "gi");
      if (namePattern.test(cleaned)) {
        hadPii = true;
        cleaned = cleaned.replace(namePattern, "[nama-siswa]");
      }
    }
  }

  return { cleaned: cleaned.trim(), hadPii };
}
