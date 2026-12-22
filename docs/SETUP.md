# Panduan Setup Step-by-Step FisikaLab (`SETUP.md`)

Panduan ini disusun langkah demi langkah untuk menjalankan proyek secara lokal maupun produksi dengan biaya **Rp0** menggunakan layanan gratis (**Supabase Free**, **Groq Free**, dan **Vercel Hobby**).

---

## Langkah 1 — Pastikan Prasyarat Lokal Terpasang
Buka PowerShell di folder proyek (`c:\Users\hylmi\Desktop\APKDWI`) dan jalankan:
```powershell
node -v
npm -v
git --version
```
Pastikan `Node.js` versi 20 atau lebih baru (`v24.20.0` teruji) dan `npm` tersedia.

---

## Langkah 2 — Pasang Dependensi Proyek
```powershell
npm install
```
*(Jika belum pernah memasang browser Playwright untuk uji E2E, jalankan `npx playwright install chromium`.)*

---

## Langkah 3 — Siapkan Proyek Supabase Free (DEV & PROD)
Sesuai Bagian 15.2 dokumen arsitektur, paket **Supabase Free** mengizinkan **2 proyek aktif**. Buat 2 proyek di [supabase.com](https://supabase.com):
1. **`fisikalab-dev`** — untuk pengujian di laptop dan branch `preview`.
2. **`fisikalab-prod`** — khusus data penelitian asli pada branch `main`.

> **Catatan Wilayah:** Pilih region terdekat (mis. **Singapore / `ap-southeast-1`**) agar latensi bagi siswa di Indonesia rendah.

Pada masing-masing proyek, masuk ke **Project Settings → API** dan catat 3 nilai berikut:
- **Project URL** → untuk `NEXT_PUBLIC_SUPABASE_URL`
- **`anon` / `public` key** → untuk `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- **`service_role` key** → untuk `SUPABASE_SERVICE_ROLE_KEY` *(Rahasia! Jangan pernah memakai awalan `NEXT_PUBLIC_` dan jangan dibagikan)*

---

## Langkah 4 — Jalankan 4 Migrasi Database Secara Berurutan
Buka **SQL Editor** di Dashboard Supabase (lakukan di proyek `dev`, lalu ulangi di proyek `prod` saat siap rilis), kemudian jalankan isi file berikut **satu per satu secara berurutan**:

1. `supabase/migrations/0001_initial_schema.sql` *(Membuat 22 tabel, constraints, dan indeks)*
2. `supabase/migrations/0002_views_functions_triggers.sql` *(Membuat view `v_n_gain`, `v_user_level`, `v_indicator_scores`, trigger proteksi, dan fungsi tes/XP)*
3. `supabase/migrations/0003_rls_policies.sql` *(Mengaktifkan Row Level Security pada semua 22 tabel)*
4. `supabase/migrations/0004_seed_draft_content.sql` *(Mengisi indikator LS1–LS3, 8 lencana, 4 modul M1–M4, materi, misi, dan contoh soal berlabel `[DRAFT]`)*

### Verifikasi Cepat Migrasi di SQL Editor:
Jalankan query ini untuk memastikan seluruh 22 tabel dan 4 modul sudah masuk:
```sql
select count(*) as total_tables
from information_schema.tables
where table_schema = 'public' and table_type = 'BASE TABLE';

select order_no, title, is_published from public.modules order by order_no;
```
Hasil yang diharapkan: `total_tables = 22` dan tampil 4 baris modul (`M1` s.d. `M4`).

---

## Langkah 5 — Konfigurasi Autentikasi (Email & Google OAuth)
Masuk ke Supabase Dashboard → **Authentication**:

1. **URL Configuration (`Authentication → URL Configuration`):**
   - **Site URL:** `http://localhost:3000` (saat dev) atau `https://<domain-vercel-anda>` (saat prod).
   - **Redirect URLs:** tambahkan kedua URL berikut:
     - `http://localhost:3000/auth/callback`
     - `https://<domain-vercel-anda>/auth/callback`

2. **Email Provider (`Authentication → Providers → Email`):**
   - Pastikan **Enable Email provider** aktif.
   - *(Opsional saat development)*: Jika ingin siswa uji langsung login tanpa menunggu email konfirmasi, Anda dapat mematikan sementara **Confirm email** di proyek `dev`. **Biarkan aktif** di proyek `prod` untuk mencegah akun spam.

3. **Google OAuth (`Authentication → Providers → Google`):**
   - Buat OAuth Client ID di [Google Cloud Console](https://console.cloud.google.com/) (*APIs & Services → Credentials → OAuth 2.0 Client IDs → Web application*).
   - Masukkan **Authorized redirect URI** dari halaman Supabase Google Provider (`https://<project-ref>.supabase.co/auth/v1/callback`).
   - Tempel **Client ID** dan **Client Secret** ke Supabase Google Provider, lalu klik **Save**.

---

## Langkah 6 — Siapkan API Key Groq (Chatbot Socratic)
1. Daftar/masuk ke [console.groq.com](https://console.groq.com/).
2. Buka menu **API Keys → Create API Key**, lalu salin key (`gsk_...`).
3. Cek menu **Limits** pada console Groq untuk memastikan model `llama-3.3-70b-versatile` dan `llama-3.1-8b-instant` aktif pada organisasi gratis Anda.
4. Pastikan **Gemini tetap nonaktif** (`ENABLE_GEMINI_FALLBACK=false`) sesuai kebijakan privasi default.

---

## Langkah 7 — Buat dan Isi File `.env.local`
Salin template `.env.example` menjadi `.env.local`:
```powershell
Copy-Item .env.example .env.local
```
Lalu buat token acak untuk `CRON_SECRET` menggunakan PowerShell:
```powershell
-join ((48..57 + 65..90 + 97..122) | Get-Random -Count 32 | ForEach-Object {[char]$_})
```
Buka `.env.local` dan lengkapi bagian wajib berikut (sambungkan ke proyek Supabase **`dev`** saat pengembangan lokal):
```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...

GROQ_API_KEY=gsk_...
GROQ_MODEL_PRIMARY=llama-3.3-70b-versatile
GROQ_MODEL_LIGHT=llama-3.1-8b-instant

ENABLE_GEMINI_FALLBACK=false
GEMINI_API_KEY=

CRON_SECRET=<hasil-32-karakter-acak>
```

---

## Langkah 8 — Verifikasi Lokal & Jalankan Aplikasi
1. Jalankan pemeriksaan menyeluruh sebelum membuka browser:
   ```powershell
   npm run lint
   npm run typecheck
   npm run test
   npm run build
   ```
2. Jalankan server lokal:
   ```powershell
   npm run dev
   ```
3. Buka `http://localhost:3000/api/health` di browser. Pastikan hasilnya:
   ```json
   {"status":"ok","db":"connected"}
   ```
   *(Jika `"db":"error"`, periksa kembali `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, dan pastikan migrasi SQL Langkah 4 sudah dijalankan.)*

---

## Langkah 9 — Membuat Akun Guru Pertama (Wajib via Database)
Sesuai aturan keamanan (`[KEPUTUSAN]` K7), tidak ada tombol ubah role di antarmuka web.

1. Buka `http://localhost:3000/daftar` dan daftarkan email Anda (atau masuk lewat Google).
2. Buka **Supabase Dashboard → SQL Editor** dan jalankan query berikut (ganti alamat email dengan email akun guru Anda):
   ```sql
   update public.profiles p
   set
     role = 'teacher',
     full_name = coalesce(nullif(p.full_name, ''), 'Guru Fisika'),
     consent_at = now(),
     consent_version = 'v1.0-2026-12'
   from auth.users u
   where p.id = u.id
     and u.email = 'email.guru@contoh.sch.id';
   ```
3. Logout lalu login kembali di `http://localhost:3000/masuk`. Anda akan otomatis diarahkan ke **`/guru`**.

---

## Langkah 10 — Setup Awal di Dashboard Guru (`/guru`)
Sebelum menguji akun siswa, lakukan langkah ini dari akun guru:
1. Buka **`/guru/kelas`**:
   - Buat minimal 2 kelas: misal **`X-A`** (kelompok **Eksperimen**) dan **`X-B`** (kelompok **Kontrol**).
   - Catat **Kode Gabung** 8 karakter masing-masing kelas.
   - Pada bagian **Atur Jendela Waktu Tes**, atur jadwal **Pretest** untuk Modul 1 (pastikan waktu buka < sekarang < waktu tutup agar tes bisa langsung diuji).
2. Buka **`/guru/soal`** dan **`/guru/modul`**:
   - Tinjau konten bertanda **`[DRAFT]`** bersama pembimbing/ahli materi sebelum mengunci soal tes dan membuka kelas ke siswa nyata.

---

## Langkah 11 — Uji Akun Siswa (Eksperimen vs Kontrol vs Umum)
Gunakan jendela **Incognito / Private Browser** terpisah untuk menguji:
1. Daftar akun siswa baru di `/daftar`.
2. Di halaman `/app/onboarding`, isi nama lengkap, centang persetujuan data, dan masukkan kode gabung kelas **Eksperimen** (atau kosongkan untuk menjadi **Pengguna Umum**).
3. Verifikasi alur:
   - Siswa Eksperimen mengerjakan **Pretest** Modul 1 → Materi (tunggu 15 detik agar tombol *Tandai Selesai* aktif) → Misi + Hint + Chatbot → **Posttest** (memakai form lawan pretest + mengisi angket kontaminasi) → Lihat hasil & N-Gain.
   - Siswa Kontrol hanya melihat gerbang tes tanpa tab Materi/Misi/Chatbot.
4. Di akun Guru (`/guru/analitik` dan `/guru/ekspor`), verifikasi data siswa muncul dan unduhan CSV hanya memakai `anon_code` tanpa nama asli.

---

## Langkah 12 — Deploy ke Vercel Hobby (Gratis)
1. Push kode ke repositori GitHub pribadi/organisasi Anda (**pastikan `.env.local` tidak ikut ter-commit**; Next.js `.gitignore` mengabaikan `.env*`).
2. Hubungkan repositori ke **Vercel** (paket **Hobby**).
3. Di **Vercel → Settings → Environment Variables**, masukkan seluruh variabel dari Langkah 7 dengan kredensial proyek Supabase **`prod`** untuk environment **Production** (dan proyek **`dev`** untuk **Preview**).
4. Setelah deploy selesai, salin domain produksi (`https://<nama-app>.vercel.app`), lalu perbarui **Site URL** dan **Redirect URLs** di Supabase Authentication proyek **`prod`** (Langkah 5).
5. Cron job pada `vercel.json` (`/api/cron/keepalive`) akan otomatis aktif di Vercel Production setiap 3 hari untuk menjaga proyek Supabase Free tidak dijeda.

---

## Pemecahan Masalah Umum (Troubleshooting)

| Gejala | Penyebab Umum | Solusi |
|---|---|---|
| `/api/health` mengembalikan `{"status":"degraded","db":"error"}` | Migrasi SQL belum dijalankan atau key Supabase salah | Jalankan `0001`–`0004` di SQL Editor dan cek `.env.local` lalu restart `npm run dev`. |
| Login Google gagal / kembali ke `/masuk?error=auth_callback_failed` | Redirect URL belum didaftarkan di Supabase atau Google Cloud Console | Pastikan `http://localhost:3000/auth/callback` terdaftar di Supabase *Redirect URLs*, dan URI callback Supabase terdaftar di Google Cloud Console. |
| Akun guru tetap masuk ke `/app` (halaman siswa) | Role masih `student` atau session belum refresh | Jalankan query `UPDATE public.profiles SET role = 'teacher'` di SQL Editor lalu logout dan login ulang. |
| Tombol *Mulai Pretest* ditolak `403` | Siswa belum gabung kelas, atau jendela tes belum diatur/di luar jam | Atur jendela waktu tes di `/guru/kelas` untuk kelas & modul terkait. |
| Chatbot langsung masuk mode *Petunjuk Tertulis* (`hint_only`) | `GROQ_API_KEY` kosong/salah atau kuota harian habis | Pastikan `GROQ_API_KEY` valid di `.env.local` dan restart server. |
| Embed YouTube atau PhET tidak muncul di jaringan sekolah | Firewall sekolah memblokir domain YouTube/PhET | Klik tautan *Buka di tab baru* di bawah embed atau siapkan tautan unduhan materi cadangan. |
