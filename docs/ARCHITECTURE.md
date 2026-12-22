# Arsitektur Sistem (`ARCHITECTURE.md`)

Mengacu pada Bagian 15 & 16 [Arsitektur_Website_Pembelajaran_Usaha_Energi (1).pdf](file:///c:/Users/hylmi/Desktop/APKDWI/docs/Arsitektur_Website_Pembelajaran_Usaha_Energi%20(1).pdf).

## 1. Pola Arsitektur
Satu proyek **Next.js App Router** (Frontend + Route Handlers `/api/*`) yang di-deploy ke **Vercel Hobby**, terhubung ke **Supabase Free** (Auth + PostgreSQL + RLS), dan **Groq API** sebagai penyedia model bahasa utama (Gemini API cadangan nonaktif secara default).

## 2. Batas Keamanan & Pemisahan Tanggung Jawab
- **Browser Klien:** Hanya memegang session cookie/JWT Supabase, merender UI + KaTeX + iframe PhET/YouTube (diizinkan via CSP). Tidak pernah menerima `is_correct`, `numeric_answer`, `explanation` sebelum soal selesai, maupun API key LLM/`service_role`.
- **Route Handlers (`/api/*`):** Satu-satunya jalur penulisan untuk `attempts`, `test_sessions`, `test_surveys`, `xp_transactions`, `material_progress`, `mission_progress`, `student_badges`, dan `chat_messages`. Memvalidasi seluruh input dengan `zod`, memeriksa role dan `cohort.group_type` di server, dan menegakkan rate limit.
- **PostgreSQL + RLS:** Lapis pertahanan kedua pada seluruh 22 tabel. Trigger database mencegah perubahan `role`/`anon_code`/`cohort_id` dari klien, mencegah modifikasi soal `is_locked`, dan memastikan form posttest berbeda dari pretest.
- **RAG Ringan Tanpa Vector DB:** Pencarian teks penuh PostgreSQL (`to_tsvector` + `ts_rank`) pada tabel `materials` (termasuk basis pengetahuan tersembunyi `is_visible = false`).
