# Checklist Persyaratan & Status Implementasi (`REQUIREMENTS.md`)

Sumber kebenaran: [Arsitektur_Website_Pembelajaran_Usaha_Energi (1).pdf](file:///c:/Users/hylmi/Desktop/APKDWI/docs/Arsitektur_Website_Pembelajaran_Usaha_Energi%20(1).pdf) (Bagian 5, 6, dan 7).
Legenda Prioritas: `M` = Must Have, `S` = Should Have, `C` = Could Have.
Legenda Status: `[ ]` Belum mulai, `[x]` Terimplementasi & Teruji.

## A. Kebutuhan Fungsional

### Autentikasi & Akun (`AUTH`)
- `[x]` `FR-AUTH-01` (M): Siswa daftar sendiri dengan Google OAuth atau email & kata sandi (`/daftar`, `/masuk`, `/auth/callback`).
- `[x]` `FR-AUTH-02` (M): Login, logout, dan reset kata sandi email (`AuthForm.tsx`).
- `[x]` `FR-AUTH-03` (M): Akun baru otomatis berperan `student` via DB trigger (`0002`); peran `teacher` hanya via DB/service role.
- `[x]` `FR-AUTH-04` (M): Onboarding lengkapi nama dan persetujuan penggunaan data berversi (`/app/onboarding`, `POST /api/profile/complete`).
- `[x]` `FR-AUTH-05` (M): Gabung kelas via kode gabung sekali saja (`POST /api/cohorts/join`); perubahan kelas hanya oleh guru (`PATCH /api/teacher/students/[id]/cohort`).
- `[x]` `FR-AUTH-06` (M): Kode anonim (`anon_code`) acak unik per siswa.

### Modul & Materi (`MOD`, `MAT`)
- `[x]` `FR-MOD-01` (M): Daftar 4 modul beserta status (`locked`, `in_progress`, `completed`) & progres (`/app/modul`).
- `[x]` `FR-MOD-02` (M): Detail modul menampilkan materi, misi, latihan, dan status tes sesuai jenis akun (`/app/modul/[id]`).
- `[x]` `FR-MAT-01` (M): Materi teks dengan KaTeX (`MathText.tsx`) dan ringkasan rumus.
- `[x]` `FR-MAT-02` (M): Materi video embed YouTube mode privasi (`EmbedViewer.tsx`).
- `[x]` `FR-MAT-03` (M): Materi simulasi embed PhET Energy Skate Park dengan petunjuk pengamatan.
- `[x]` `FR-MAT-04` (C): Flashcard rumus dan konsep (`FlashcardDeck.tsx`).
- `[x]` `FR-MAT-05` (M): Penanda materi selesai dengan pemeriksaan waktu tinggal minimum di server (`POST /api/materials/[id]/complete`).

### Misi & Bank Soal (`MIS`, `QST`)
- `[x]` `FR-MIS-01` (M): Misi skenario STEM berisi beberapa soal berurutan (`/app/modul/[id]/misi/[xid]`).
- `[x]` `FR-MIS-02` (M): Status misi (`locked`, `in_progress`, `completed`) & `best_score` tersimpan (`mission_progress`).
- `[x]` `FR-QST-01` (M): Soal pilihan ganda dengan umpan balik khusus pengecoh (`gradeQuestion`).
- `[x]` `FR-QST-02` (M): Soal numerik dengan toleransi penilaian.
- `[x]` `FR-QST-03` (M): Hint bertahap level 1–3 per soal; setiap hint tercatat (`POST /api/questions/[id]/hint`).
- `[x]` `FR-QST-04` (M): Pembahasan langkah demi langkah setelah soal selesai/hint habis.
- `[x]` `FR-QST-05` (M): Kunci jawaban tidak pernah dikirim sebelum soal selesai (`sanitizeQuestionForStudent`); penilaian di server.
- `[x]` `FR-QST-06` (M): Soal tes (`purpose='test'`) ditolak (`403`) pada latihan atau misi.
- `[x]` `FR-QST-07` (M): Setiap soal memiliki 1 indikator literasi sains (`LS1`–`LS3`).
- `[x]` `FR-QST-08` (S): Kuis latihan akhir modul dengan pembahasan otomatis (`/app/modul/[id]/latihan`).

### Tes Penelitian (`TST`)
- `[x]` `FR-TST-01` (M): Pretest & posttest per modul, masing-masing 1x per siswa (`uq_test_once`).
- `[x]` `FR-TST-02` (M): Form A & B dirotasi acak pada pretest; posttest memakai form lawan (`fn_assign_form` + trigger).
- `[x]` `FR-TST-03` (M): Tes hanya terbuka pada jendela waktu yang ditetapkan guru per kelas (`fn_can_start_test`).
- `[x]` `FR-TST-04` (S): Jawaban tes tersimpan otomatis (`autosave` via `POST /api/tests/[sid]/answer`).
- `[x]` `FR-TST-05` (M): Server menilai & menyimpan skor 0–100 saat tes dikirim (`POST /api/tests/[sid]/submit`).
- `[x]` `FR-TST-06` (M): Hint & chatbot nonaktif (`403`) selama sesi tes terbuka.
- `[x]` `FR-TST-07` (M): Angket pasca-posttest kontaminasi (`test_surveys`).
- `[x]` `FR-TST-08` (M): Akun kelas kontrol hanya mengakses tes (mode khusus tes di UI, API, & RLS).
- `[x]` `FR-TST-09` (S): Posttest kelas eksperimen terbuka setelah materi & misi wajib selesai.

### Gamifikasi & Progres (`GAM`, `PRG`)
- `[x]` `FR-GAM-01` (M): XP diberikan sekali per sumber (`question`, `mission`, `material`) di server (`fn_award_xp`).
- `[x]` `FR-GAM-02` (M): XP soal berkurang sesuai jumlah hint dan percobaan (`computeQuestionXp`).
- `[x]` `FR-GAM-03` (M): Level dihitung dari total XP (`floor(sqrt(XP/50)) + 1`).
- `[x]` `FR-GAM-04` (M): Progress bar pada dashboard, modul, dan misi.
- `[x]` `FR-GAM-05` (S): Lencana berbasis penguasaan indikator & ketuntasan modul (`evaluateAndAwardBadges`).
- `[x]` `FR-GAM-06` (S): Unlock modul berurutan setelah syarat modul sebelumnya (`computeModulesStatus`).
- `[x]` `FR-GAM-07` (C): Papan peringkat dinonaktifkan secara default (`leaderboardEnabledByDefault: false`).
- `[x]` `FR-PRG-01` (M): Dashboard siswa menampilkan XP, level, progres modul, dan lencana (`/app`).
- `[x]` `FR-PRG-02` (S): Riwayat aktivitas XP & hasil tes siswa (`/app/progres`, `/app/pencapaian`).

### AI Chatbot (`CHT`)
- `[x]` `FR-CHT-01` (M): Sesi chat terikat modul & opsional soal aktif (`/app/chat`, `POST /api/chat/sessions`).
- `[x]` `FR-CHT-02` (M): Pendekatan Socratic: pertanyaan pemandu & petunjuk bertahap (`buildSocraticSystemPrompt`).
- `[x]` `FR-CHT-03` (M): Dibatasi pada materi Usaha & Energi; tolak sopan di luar topik (`evaluateTopicGuard`).
- `[x]` `FR-CHT-04` (M): Batas pemakaian dinamis per siswa per hari & anggaran harian global (`getStudentDailyQuotaStatus`).
- `[x]` `FR-CHT-05` (M): Data pribadi di-scrub sebelum dikirim (`scrubPersonalData`); `full_name` tidak pernah dikirim.
- `[x]` `FR-CHT-06` (S): Riwayat percakapan dapat dilihat siswa.
- `[x]` `FR-CHT-07` (M): Chatbot nonaktif (`403`) saat sesi tes terbuka.
- `[x]` `FR-CHT-08` (M): Bila kuota habis, beralih otomatis ke mode `hint_only`.
- `[x]` `FR-CHT-09` (S): Label `topic_tag` untuk dashboard guru.
- `[x]` `FR-CHT-10` (M): Kunci jawaban soal aktif tidak dimasukkan ke prompt + filter output (`filterChatbotOutput`).

### Fitur Guru & Operasional (`TCH`, `OPS`)
- `[x]` `FR-TCH-01..13` (M/S): Seluruh halaman `/guru/*` & API `/api/teacher/*` terimplementasi dan terlindungi otorisasi guru.
- `[x]` `FR-OPS-01..03` (M/S): `/api/cron/keepalive`, `app_events`, dan `/api/health`.

## B. Kebutuhan Non-Fungsional
- `[x]` `NFR-05`, `NFR-06`, `NFR-07`: RLS 22 tabel, trigger proteksi `profiles` & soal terkunci, header CSP/HSTS, validasi Zod, rate limiter.
- `[x]` `NFR-08`, `NFR-11`, `NFR-12`, `NFR-14`: Anonimisasi & scrub, responsif 360px, autosave tes, TypeScript + Vitest + Playwright.
- `[ ]` `NFR-01`, `NFR-02`, `NFR-09`, `NFR-16`: Uji kebergunaan langsung dengan 5 siswa, Lighthouse 4G produksi, konsultasi etik kampus, dan uji beban 40 siswa serentak pada server produksi (dilakukan pada tahap Implementation/Evaluation ADDIE bersama sekolah).
