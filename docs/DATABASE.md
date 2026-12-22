# Dokumentasi Basis Data (`DATABASE.md`)

Skema PostgreSQL menggunakan tepat **22 tabel** sesuai Bagian 17 & 18 PDF, dilengkapi view analitik, fungsi domain, trigger integritas penelitian, dan Row Level Security (RLS).

## Daftar Migrasi Terstruktur
1. `supabase/migrations/0001_initial_schema.sql` — Definisi 22 tabel, constraints unik/check, serta indeks yang disarankan.
2. `supabase/migrations/0002_views_functions_triggers.sql` — Fungsi `is_teacher()`, trigger `handle_new_user`, trigger proteksi `profiles` (`trg_profiles_protect`), trigger proteksi `group_type` cohort, trigger kunci soal (`trg_questions_locked`), validasi posttest vs pretest (`trg_test_sessions_validate`), view `v_n_gain`, `v_user_level`, `v_indicator_scores`, serta fungsi `fn_assign_form`, `fn_can_start_test`, `fn_award_xp`, `fn_search_module_materials`.
3. `supabase/migrations/0003_rls_policies.sql` — Pengaktifan RLS pada seluruh 22 tabel dan kebijakan akses sesuai Tabel 34 PDF.
4. `supabase/migrations/0004_seed_draft_content.sql` — Data awal `[DRAFT]` (3 indikator LS1–LS3, 8 lencana, 4 modul M1–M4, materi teks KaTeX/YouTube/PhET/knowledge base tersembunyi, 4 misi, soal misi/latihan/pasangan tes Form A–B, opsi pengecoh, dan 3 level hint).

## Catatan Keamanan & Integritas Penelitian
- **Tidak ada akses langsung siswa ke tabel soal:** Tabel `questions`, `question_options`, dan `question_hints` hanya dapat dibaca langsung oleh `teacher` melalui RLS. Siswa mengakses soal secara aman melalui Route Handlers `/api/*` yang menyaring `is_correct`, `numeric_answer`, dan `explanation` sebelum soal selesai.
- **Tidak ada kolom turunan yang disimpan permanen:** `level` dihitung melalui `v_user_level` (`floor(sqrt(total_xp / 50)) + 1`) dan `n_gain` dihitung melalui `v_n_gain` (`(posttest - pretest) / (100 - pretest)` dengan pengecualian `pretest = 100`).
- **Immutability:** Soal tes dengan `is_locked = true` tidak dapat diubah atau dihapus beserta opsi dan hint-nya. Perubahan peran (`role`), `anon_code`, atau `cohort_id` ditolak oleh trigger bagi selain `service_role`.
