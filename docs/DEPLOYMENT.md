# Panduan Deployment Produksi Gratis (Rp0) (`DEPLOYMENT.md`)

Mengacu pada Bagian 15.4, 15.6, dan 21 [Arsitektur_Website_Pembelajaran_Usaha_Energi (1).pdf](file:///c:/Users/hylmi/Desktop/APKDWI/docs/Arsitektur_Website_Pembelajaran_Usaha_Energi%20(1).pdf).

## 1. Proyek & Environment
- **Supabase Free (2 Proyek):**
  - Proyek `DEV`: terhubung ke branch `preview` Vercel dan laptop developer.
  - Proyek `PROD`: hanya terhubung ke branch `main` Vercel Production.
  - Pastikan keempat file migrasi (`0001` s.d. `0004`) dijalankan berurutan di proyek `PROD`.
  - Pastikan minimal satu akun guru sudah ditetapkan secara manual melalui SQL Editor (`UPDATE public.profiles SET role = 'teacher' ...`).
- **Vercel Hobby (Non-komersial):**
  - Hubungkan repositori GitHub ke Vercel.
  - Jangan memasang iklan atau fitur pembayaran agar tetap sesuai ketentuan non-komersial Vercel Hobby.
  - Masukkan seluruh environment variables berikut pada Vercel Project Settings (jangan pernah gunakan prefix `NEXT_PUBLIC_` untuk key rahasia):
    - `NEXT_PUBLIC_SUPABASE_URL`
    - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
    - `SUPABASE_SERVICE_ROLE_KEY`
    - `GROQ_API_KEY`
    - `ENABLE_GEMINI_FALLBACK=false`
    - `CRON_SECRET`

## 2. Keep-Alive & Backup Berkala
- **Keep-Alive:** `vercel.json` menjadwalkan `/api/cron/keepalive` setiap 3 hari (`0 8 */3 * *`) untuk menjaga proyek Supabase Free tidak dijeda karena tidak aktif selama 7 hari. Verifikasi bahwa Vercel Cron mengirimkan header `Authorization: Bearer <CRON_SECRET>`.
- **Backup Data Penelitian:** Karena Supabase Free tidak menyediakan backup otomatis, guru/peneliti wajib mengunduh berkas CSV dari halaman `/guru/ekspor` secara berkala (minimal mingguan selama masa pengambilan data).

## 3. Daftar Periksa Sebelum Rilis Penelitian
1. Seluruh konten berlabel `[DRAFT]` pada modul, materi, soal, dan hint telah divalidasi oleh ahli materi dan ahli media.
2. Seluruh soal tes Form A dan Form B pada modul terbit sudah berpasangan lengkap dan tidak muncul di misi/latihan.
3. Jalankan `npm run typecheck`, `npm run lint`, `npm run test`, dan `npm run test:e2e`.
4. Verifikasi akses YouTube & PhET pada jaringan Wi-Fi/seluler sekolah uji coba.
5. Verifikasi kuota harian Groq pada console Groq sebelum sesi kelas serentak.
