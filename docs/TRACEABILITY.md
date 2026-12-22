# Requirement Traceability Matrix (`TRACEABILITY.md`)

Mengacu pada Tabel 40 (Bagian 20 PDF). Diperbarui setelah penyelesaian seluruh fase implementasi (Phase 1–8).

| Sumber PDF | Kebutuhan | Komponen / File Implementasi | Verifikasi / Uji | Status |
|---|---|---|---|---|
| `[ANGKET]` B3, B15, C2 | `FR-QST-03,04`, `FR-CHT-02` | `QuestionRunnerClient.tsx`, `/api/questions/[id]/hint`, `prompt-builder.ts` | `phase6-chatbot.test.ts`, `phase4-assessment-ngain.test.ts` | Terpenuhi & Teruji |
| `[ANGKET]` B16, C2 | `FR-MAT-02,03` | `EmbedViewer.tsx`, `embed-validator.ts`, `next.config.ts` CSP | `phase3-modules-embed.test.ts`, `app.spec.ts` | Terpenuhi & Teruji |
| `[ANGKET]` B7–B9, C3 | `FR-MIS-01` | `0004_seed_draft_content.sql` (M1–M4 STEM), `/app/modul/[id]/misi/[xid]` | `phase1-schema.test.ts`, UI misi | Terpenuhi (`[DRAFT]`) |
| `[ANGKET]` B11, B12 | `FR-GAM-01..06` | `gamification.ts`, `gamification-service.ts`, `/app`, `/app/progres`, `/app/pencapaian` | `phase5-gamification.test.ts` | Terpenuhi & Teruji |
| `[ANGKET]` B13, B14 | `FR-CHT-01..10` | `src/lib/ai/*`, `/api/chat/*`, `ChatbotClient.tsx` | `phase6-chatbot.test.ts` (20+ trap prompts) | Terpenuhi & Teruji |
| `[ANGKET]` C1 | `FR-MIS-01`, `FR-QST-07` | Materi & misi titik sulit (sudut, gesek, rumus) | Seed `[DRAFT]` siap validasi ahli | Terpenuhi (`[DRAFT]`) |
| `[ANGKET]` B4–B6; `[PENELITIAN]` K3 | `FR-QST-07` | `science_indicators` (LS1–LS3), `v_indicator_scores`, `/guru/indikator` | `phase1-schema.test.ts` | Terpenuhi & Teruji |
| `[PENELITIAN]` K5, K9 | `FR-TST-01..07` | `test_sessions`, `v_n_gain`, `ngain.ts`, `TestRunnerClient.tsx` | `phase4-assessment-ngain.test.ts` | Terpenuhi & Teruji |
| `[PENELITIAN]` K10 | `FR-AUTH-05`, `FR-TST-08` | `cohorts.group_type`, `is_control_student()` RLS, mode khusus tes | `security-rls.test.ts` | Terpenuhi & Teruji |
| `[PENELITIAN]` K13 | `FR-TCH-13` | `csv-export.ts`, `/api/teacher/export.csv`, `/guru/ekspor` | `phase7-csv-export.test.ts`, `security-rls.test.ts` | Terpenuhi & Teruji |
| `[PENELITIAN]` Validitas tes | `FR-TST-03,06`, `FR-TCH-06` | `cohort_test_windows`, `fn_can_start_test`, `trg_questions_locked` | `security-rls.test.ts` | Terpenuhi & Teruji |
| `[KEPUTUSAN]` K8, K11 | `FR-AUTH-01`, `NFR-07`, `FR-CHT-04` | `/daftar`, `/masuk`, `rate-limit.ts`, `quota.ts` | `phase2-auth-validation.test.ts`, `app.spec.ts` | Terpenuhi & Teruji |
| `[REKOMENDASI]` Privasi | `FR-AUTH-04,06`, `FR-CHT-05` | `OnboardingForm.tsx`, `anon_code`, `scrubber.ts`, `csv-export.ts` | `phase6-chatbot.test.ts`, `phase7-csv-export.test.ts` | Terpenuhi & Teruji |
| `[REKOMENDASI]` Free tier | `FR-OPS-01..03` | `/api/health`, `/api/cron/keepalive`, `vercel.json`, `app_events` | `security-rls.test.ts`, `app.spec.ts` | Terpenuhi & Teruji |
