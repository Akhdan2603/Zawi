# Catatan Keputusan Teknis & Penelitian (`DECISIONS.md`)

Dokumen ini mencatat seluruh keputusan yang ditetapkan dari [Arsitektur_Website_Pembelajaran_Usaha_Energi (1).pdf](file:///c:/Users/hylmi/Desktop/APKDWI/docs/Arsitektur_Website_Pembelajaran_Usaha_Energi%20(1).pdf) serta keputusan teknis selama implementasi agar penulisan skripsi dan pemeliharaan sistem terjaga ketelusurannya.

## 1. Keputusan Penelitian Tetap (`[KEPUTUSAN]`)
| Kode | Keputusan | Status Implementasi |
|---|---|---|
| K1 | Jenjang SMA Kelas X (Fase E), Kurikulum Merdeka | Diterapkan pada modul M1–M4 & bahasa Indonesia SMA |
| K2 | CP & 4 tujuan pembelajaran (TP) menjadi 4 modul | M1–M4 pada `supabase/migrations/0004_seed_draft_content.sql` |
| K3 | Kerangka literasi sains PISA (OECD) pada setiap soal | Tabel `science_indicators` (LS1, LS2, LS3), FK wajib di `questions` |
| K4 | STEM hanya sebagai konteks soal dan misi, bukan variabel penelitian | Skenario misi kontekstual pada tabel `missions` |
| K5 | Model R&D ADDIE (uji validitas, kepraktisan, keefektifan via pretest-posttest & N-Gain) | `v_n_gain` dan `/guru/analitik` |
| K6 | Skala Likert 4 poin dan konvensi persentase skor | Tercatat untuk instrumen angket |
| K7 | Dua peran saja: `student` dan `teacher` | Constraint `role IN ('student','teacher')`, tidak ada ubah role di frontend |
| K8 | Siswa mendaftar sendiri dan website dipakai publik sejak awal | `/daftar`, `/masuk` (Google OAuth & Email) |
| K9 | Pretest dan posttest per modul, tanpa pengulangan, soal paralel Form A & B | `UNIQUE(student_id, module_id, type)` & trigger rotasi form |
| K10 | Kelompok pembanding (kelas kontrol) memakai kelas lain tanpa fitur belajar website | `cohorts.group_type = 'control'` + blokir materi/misi/chat/gamifikasi |
| K11 | Website langsung publik tanpa fase tertutup (invite-only) | Mitigasi kontaminasi via `test_surveys` pasca-posttest |
| K12 | Pengembangan dibantu AI penuh dengan target biaya Rp0 | Next.js + Vercel Hobby + Supabase Free + Groq Free + Vitest/Playwright |
| K13 | Ekspor data CSV wajib (identitas anonim, pretest, posttest, N-Gain, XP, progres) | `/api/teacher/export.csv` dengan `anon_code`, tanpa `full_name` |

## 2. Keputusan Teknis Implementasi
- **Package Manager:** Menggunakan `npm` (Node `v24.20.0`) karena `pnpm` tidak terpasang pada lingkungan lokal.
- **22 Tabel Database:** Mematuhi tepat 22 tabel sesuai Bagian 17 PDF tanpa menambah tabel baru. State sementara sisi server seperti timestamp pembukaan materi (untuk minimum dwell time) dan pembukaan hint pra-attempt disimpan sebagai event terstruktur pada `app_events` (menggunakan `student_id` / `anon_code`, tanpa PII).
- **Soal Tes Belum Berpasangan saat Draft:** `questions` menegakkan `CHECK (purpose = 'test' => form IS NOT NULL AND pair_key IS NOT NULL)`. Saat guru membuat soal tes baru sebelum dipasangkan, sistem memberi `pair_key` unik sementara; status "belum berpasangan" dideteksi ketika hanya ada 1 soal aktif pada `pair_key` tersebut, dan `POST /api/teacher/questions/pair` menyamakan `pair_key` antara Form A dan Form B.
- **Akurasi Fisika:** Rumusan tanpa syarat $W = \Delta E_k = -\Delta E_p$ ditolak di seluruh materi dan prompt AI. Hanya $W_{\text{total}} = \Delta E_k$, $W_{\text{konservatif}} = -\Delta E_p$, dan $W_{\text{nk}} = \Delta E_m$ yang digunakan.
- **Parameter `[ASUMSI]` Terpusat:** Seluruh nilai awal yang menunggu kalibrasi (faktor XP, threshold lencana, dwell time minimum, batas karakter/token/kuota chatbot, FTS language config) ditempatkan di `src/lib/config/research.ts`.
