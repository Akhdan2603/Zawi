# Rencana & Panduan Pengujian (`TESTING.md`)

## Jenis Pengujian
1. **Unit Tests (`npm run test:unit` — Vitest):**
   - Konfigurasi penelitian (`ENABLE_GEMINI_FALLBACK=false`, domain allowlist, parameter `[ASUMSI]`).
   - Perhitungan N-Gain (`pretest=40, posttest=70 -> 0.50`, `pretest=100 -> null`).
   - Perhitungan XP (`10` dengan 1 hint -> `8`, penalti percobaan, idempotensi) dan level.
   - Penilaian MCQ & numerik bertoleransi serta pembersihan kunci jawaban dari payload siswa.
   - Pipeline chatbot: PII scrubber, topic guard, 20+ prompt jebakan/injection, kuota dinamis, fallback `hint_only`.
2. **Integration & RLS Tests (`npm run test:integration` — Vitest):**
   - Isolasi dua akun siswa, larangan eskalasi peran, mode khusus tes kelas kontrol, gerbang waktu tes, rotasi Form A/B, larangan pengulangan tes, soal terkunci, dan ekspor CSV anonim.
3. **End-to-End & Responsivitas (`npm run test:e2e` — Playwright):**
   - Alur siswa eksperimen, siswa kontrol, pengguna umum, dan guru pada viewport mobile `360px` dan desktop `1280px`.
