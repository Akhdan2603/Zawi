-- Migration 0003: Row Level Security (RLS) across all 22 tables
-- Strictly aligned with Table 34 (Section 15.3) & Lampiran C of the Architecture PDF

-- Enable RLS on all 22 tables
alter table public.cohorts enable row level security;
alter table public.profiles enable row level security;
alter table public.modules enable row level security;
alter table public.materials enable row level security;
alter table public.missions enable row level security;
alter table public.science_indicators enable row level security;
alter table public.questions enable row level security;
alter table public.question_options enable row level security;
alter table public.question_hints enable row level security;
alter table public.cohort_test_windows enable row level security;
alter table public.test_sessions enable row level security;
alter table public.test_surveys enable row level security;
alter table public.attempts enable row level security;
alter table public.material_progress enable row level security;
alter table public.mission_progress enable row level security;
alter table public.xp_transactions enable row level security;
alter table public.badges enable row level security;
alter table public.student_badges enable row level security;
alter table public.chat_sessions enable row level security;
alter table public.chat_messages enable row level security;
alter table public.ai_usage_daily enable row level security;
alter table public.app_events enable row level security;

-- Helper: check if authenticated user belongs to a control cohort
create or replace function public.is_control_student() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (
    select 1
    from public.profiles p
    join public.cohorts c on c.id = p.cohort_id
    where p.id = auth.uid()
      and p.role = 'student'
      and c.group_type = 'control'
  );
$$;

-- 1. profiles
create policy profiles_select_own on public.profiles
  for select to authenticated using (id = auth.uid());
create policy profiles_select_teacher on public.profiles
  for select to authenticated using (public.is_teacher());
create policy profiles_update_own_name on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- 2. cohorts (Note: join_code must never be exposed to students via direct select; API projects safe columns)
create policy cohorts_teacher_all on public.cohorts
  for all to authenticated using (public.is_teacher()) with check (public.is_teacher());
create policy cohorts_student_read_own on public.cohorts
  for select to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.cohort_id = cohorts.id
    )
  );

-- 3. modules
create policy modules_teacher_all on public.modules
  for all to authenticated using (public.is_teacher()) with check (public.is_teacher());
create policy modules_student_read_published on public.modules
  for select to authenticated using (is_published = true);

-- 4. materials (Control group has NO access; hidden chatbot-only materials hidden from students)
create policy materials_teacher_all on public.materials
  for all to authenticated using (public.is_teacher()) with check (public.is_teacher());
create policy materials_student_read on public.materials
  for select to authenticated
  using (
    is_visible = true
    and not public.is_control_student()
    and exists (
      select 1 from public.modules m
      where m.id = materials.module_id and m.is_published = true
    )
  );

-- 5. missions (Control group has NO access)
create policy missions_teacher_all on public.missions
  for all to authenticated using (public.is_teacher()) with check (public.is_teacher());
create policy missions_student_read on public.missions
  for select to authenticated
  using (
    not public.is_control_student()
    and exists (
      select 1 from public.modules m
      where m.id = missions.module_id and m.is_published = true
    )
  );

-- 6. science_indicators
create policy indicators_teacher_all on public.science_indicators
  for all to authenticated using (public.is_teacher()) with check (public.is_teacher());
create policy indicators_student_read on public.science_indicators
  for select to authenticated using (true);

-- 7-9. questions, question_options, question_hints
-- Students have NO direct SELECT access (prevents leaking is_correct, numeric_answer, explanation)
create policy questions_teacher_all on public.questions
  for all to authenticated using (public.is_teacher()) with check (public.is_teacher());
create policy question_options_teacher_all on public.question_options
  for all to authenticated using (public.is_teacher()) with check (public.is_teacher());
create policy question_hints_teacher_all on public.question_hints
  for all to authenticated using (public.is_teacher()) with check (public.is_teacher());

-- 10. cohort_test_windows
create policy windows_teacher_all on public.cohort_test_windows
  for all to authenticated using (public.is_teacher()) with check (public.is_teacher());
create policy windows_student_read_own on public.cohort_test_windows
  for select to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.cohort_id = cohort_test_windows.cohort_id
    )
  );

-- 11-13. test_sessions, test_surveys, attempts (Read own; write only via server/service_role)
create policy test_sessions_select_own on public.test_sessions
  for select to authenticated using (student_id = auth.uid());
create policy test_sessions_select_teacher on public.test_sessions
  for select to authenticated using (public.is_teacher());

create policy test_surveys_select_own on public.test_surveys
  for select to authenticated
  using (
    exists (
      select 1 from public.test_sessions ts
      where ts.id = test_surveys.test_session_id and ts.student_id = auth.uid()
    )
  );
create policy test_surveys_select_teacher on public.test_surveys
  for select to authenticated using (public.is_teacher());

create policy attempts_select_own on public.attempts
  for select to authenticated using (student_id = auth.uid());
create policy attempts_select_teacher on public.attempts
  for select to authenticated using (public.is_teacher());

-- 14-18. Progress & Gamification (Read own; write only via server/service_role)
create policy material_progress_select_own on public.material_progress
  for select to authenticated using (student_id = auth.uid());
create policy material_progress_select_teacher on public.material_progress
  for select to authenticated using (public.is_teacher());

create policy mission_progress_select_own on public.mission_progress
  for select to authenticated using (student_id = auth.uid());
create policy mission_progress_select_teacher on public.mission_progress
  for select to authenticated using (public.is_teacher());

create policy xp_transactions_select_own on public.xp_transactions
  for select to authenticated using (student_id = auth.uid());
create policy xp_transactions_select_teacher on public.xp_transactions
  for select to authenticated using (public.is_teacher());

create policy badges_read_all on public.badges
  for select to authenticated using (true);
create policy badges_teacher_manage on public.badges
  for all to authenticated using (public.is_teacher()) with check (public.is_teacher());

create policy student_badges_select_own on public.student_badges
  for select to authenticated using (student_id = auth.uid());
create policy student_badges_select_teacher on public.student_badges
  for select to authenticated using (public.is_teacher());

-- 19-20. chat_sessions & chat_messages
-- Students read own; teachers only read anonymized topic summaries via server API (not raw messages by default)
create policy chat_sessions_select_own on public.chat_sessions
  for select to authenticated using (student_id = auth.uid());
create policy chat_messages_select_own on public.chat_messages
  for select to authenticated
  using (
    exists (
      select 1 from public.chat_sessions cs
      where cs.id = chat_messages.session_id and cs.student_id = auth.uid()
    )
  );

-- 21-22. ai_usage_daily & app_events (Teachers read summary; written only by server)
create policy ai_usage_daily_teacher_read on public.ai_usage_daily
  for select to authenticated using (public.is_teacher());
create policy app_events_teacher_read on public.app_events
  for select to authenticated using (public.is_teacher());
