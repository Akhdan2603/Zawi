# FisikaLab: Usaha & Energi (SMA Kelas X • Fase E)

Website pembelajaran Fisika berbasis **gamifikasi penguasaan** (*mastery-based gamification*) yang terintegrasi dengan **Chatbot AI Socratic** dan **sistem asesmen penelitian kuasi-eksperimen** (*pretest–posttest* per modul dengan soal paralel Form A/B dan perhitungan N-Gain) untuk melatih literasi sains (kerangka PISA).

## Fitur Utama
- **Autentikasi & 3 Jenis Akses Siswa:** Login Google OAuth / Email + Password (`Supabase Auth`), onboarding persetujuan data (UU PDP No. 27/2022), kode anonim acak, dan kode gabung kelas (`eksperimen`, `kontrol` mode khusus tes, dan `umum`). Peran guru hanya ditetapkan melalui database.
- **4 Modul Pembelajaran Terstruktur:** M1 Usaha oleh Gaya, M2 Teorema Usaha-Energi, M3 Kekekalan Energi Mekanik, dan M4 Soal Kontekstual & Efisiensi Energi.
- **Materi Interaktif & Rumus Fisika:** Markdown + KaTeX, video YouTube mode privasi, simulasi PhET Energy Skate Park, dan flashcard konsep.
- **Misi Kontekstual STEM & Bank Soal:** Soal MCQ (dengan umpan balik pengecoh) & numerik bertoleransi, 3 level hint tertulis, pembahasan bertahap, serta pemetaan indikator literasi sains (`LS1`, `LS2`, `LS3`).
- **Gamifikasi Berbasis Penguasaan:** Buku besar `xp_transactions` idempoten, pengurangan XP sesuai hint dan percobaan, level turunan dari total XP, dan lencana berbasis penguasaan.
- **Chatbot AI Socratic (Groq Utama, Gemini Nonaktif Default):** RAG ringan via PostgreSQL Full-Text Search, PII scrubber otomatis, batasan topik Usaha & Energi, kuota harian dinamis, fallback otomatis ke mode petunjuk tertulis, dan nonaktif saat tes berlangsung.
- **Asesmen Penelitian & Dashboard Guru:** Jendela waktu tes per kelas, rotasi Form A/B tanpa pengulangan, autosave, penilaian server, angket pasca-posttest kontaminasi, analitik N-Gain & indikator, ringkasan topik chatbot, serta ekspor CSV anonim.

## Stack Teknologi
- Next.js (App Router) + React + TypeScript + Tailwind CSS
- Supabase (PostgreSQL + Auth + Row Level Security)
- Groq API (utama) & Gemini API (cadangan nonaktif secara default)
- KaTeX, Zod, Vitest, Playwright

## Dokumentasi Proyek
- [REQUIREMENTS.md](docs/REQUIREMENTS.md) — Checklist kebutuhan fungsional & non-fungsional.
- [TRACEABILITY.md](docs/TRACEABILITY.md) — Matriks keterlacakan dari dokumen arsitektur ke kode & uji.
- [ARCHITECTURE.md](docs/ARCHITECTURE.md) — Arsitektur komponen & batas keamanan.
- [DATABASE.md](docs/DATABASE.md) — Skema 22 tabel, trigger, view, dan RLS.
- [SETUP.md](docs/SETUP.md) — Panduan setup lokal & migrasi Supabase.
- [TESTING.md](docs/TESTING.md) — Panduan pengujian unit, integrasi, dan E2E.
- [DEPLOYMENT.md](docs/DEPLOYMENT.md) — Panduan deployment gratis (Vercel Hobby + Supabase Free).
- [DECISIONS.md](docs/DECISIONS.md) — Catatan keputusan penelitian & teknis.

## Memulai Cepat
```powershell
Copy-Item .env.example .env.local
npm install
npm run dev
```
