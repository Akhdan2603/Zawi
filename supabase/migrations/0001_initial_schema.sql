-- Migration 0001: Core 22-table schema for Website Pembelajaran Usaha dan Energi (Fase E)
-- Strictly aligned with Section 17 & 18 of docs/Arsitektur_Website_Pembelajaran_Usaha_Energi (1).pdf

create extension if not exists pgcrypto;

-- 1. cohorts (Identitas) - created_by FK added after profiles exists
create table if not exists public.cohorts (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null,
  name text not null,
  join_code text not null unique,
  group_type text not null check (group_type in ('treatment', 'control')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. profiles (Identitas)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'student' check (role in ('student', 'teacher')),
  cohort_id uuid null references public.cohorts(id),
  full_name text not null default '',
  anon_code text not null unique,
  consent_at timestamptz null,
  consent_version text null,
  created_at timestamptz not null default now()
);

alter table public.cohorts
  add constraint cohorts_created_by_fkey
  foreign key (created_by) references public.profiles(id);

-- 3. modules (Konten)
create table if not exists public.modules (
  id uuid primary key default gen_random_uuid(),
  created_by uuid null references public.profiles(id),
  title text not null,
  learning_objective text not null,
  order_no int not null,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

-- 4. materials (Konten)
create table if not exists public.materials (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.modules(id) on delete cascade,
  type text not null check (type in ('text', 'video', 'simulation', 'flashcard')),
  title text not null,
  content text not null default '',
  embed_url text null,
  is_required boolean not null default true,
  is_visible boolean not null default true,
  order_no int not null,
  created_at timestamptz not null default now()
);

-- 5. missions (Konten)
create table if not exists public.missions (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.modules(id) on delete cascade,
  title text not null,
  scenario text not null,
  xp_reward int not null default 30 check (xp_reward >= 0),
  is_required boolean not null default true,
  order_no int not null,
  created_at timestamptz not null default now()
);

-- 6. science_indicators (Konten)
create table if not exists public.science_indicators (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text not null,
  source_reference text not null default '',
  created_at timestamptz not null default now()
);

-- 7. questions (Konten)
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.modules(id) on delete cascade,
  mission_id uuid null references public.missions(id) on delete set null,
  indicator_id uuid not null references public.science_indicators(id),
  purpose text not null check (purpose in ('test', 'practice', 'mission')),
  form text null check (form in ('A', 'B')),
  pair_key uuid null,
  stem text not null,
  stimulus jsonb null,
  answer_type text not null check (answer_type in ('mcq', 'numeric')),
  numeric_answer numeric null,
  numeric_tolerance numeric null,
  explanation text not null default '',
  base_xp int not null default 10 check (base_xp >= 0),
  is_locked boolean not null default false,
  created_at timestamptz not null default now(),
  constraint chk_questions_test_form_pair check (
    (purpose = 'test' and form is not null and pair_key is not null)
    or (purpose <> 'test' and form is null)
  ),
  constraint chk_questions_numeric_fields check (
    (answer_type = 'numeric' and numeric_answer is not null)
    or (answer_type = 'mcq')
  )
);

-- 8. question_options (Konten)
create table if not exists public.question_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  label text not null check (label in ('A', 'B', 'C', 'D', 'E')),
  option_text text not null,
  is_correct boolean not null default false,
  feedback text not null default '',
  unique (question_id, label)
);

create unique index if not exists uq_question_options_one_correct
  on public.question_options (question_id)
  where is_correct = true;

-- 9. question_hints (Konten)
create table if not exists public.question_hints (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  level smallint not null check (level between 1 and 3),
  hint_text text not null,
  unique (question_id, level)
);

-- 10. cohort_test_windows (Asesmen)
create table if not exists public.cohort_test_windows (
  id uuid primary key default gen_random_uuid(),
  cohort_id uuid not null references public.cohorts(id) on delete cascade,
  module_id uuid not null references public.modules(id) on delete cascade,
  type text not null check (type in ('pretest', 'posttest')),
  opens_at timestamptz not null,
  closes_at timestamptz not null,
  unique (cohort_id, module_id, type),
  constraint chk_window_order check (closes_at > opens_at)
);

-- 11. test_sessions (Asesmen)
create table if not exists public.test_sessions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  module_id uuid not null references public.modules(id) on delete cascade,
  type text not null check (type in ('pretest', 'posttest')),
  form text not null check (form in ('A', 'B')),
  status text not null default 'in_progress' check (status in ('in_progress', 'submitted')),
  score smallint null check (score between 0 and 100),
  started_at timestamptz not null default now(),
  submitted_at timestamptz null,
  constraint uq_test_once unique (student_id, module_id, type)
);

-- 12. test_surveys (Asesmen)
create table if not exists public.test_surveys (
  test_session_id uuid primary key references public.test_sessions(id) on delete cascade,
  used_site_outside_class boolean not null,
  used_other_ai boolean not null,
  study_minutes_outside int not null check (study_minutes_outside >= 0),
  notes text null
);

-- 13. attempts (Asesmen)
create table if not exists public.attempts (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  test_session_id uuid null references public.test_sessions(id) on delete cascade,
  selected_option_id uuid null references public.question_options(id),
  answer_text text null,
  is_correct boolean not null,
  hints_used smallint not null default 0 check (hints_used between 0 and 3),
  attempt_no smallint not null default 1 check (attempt_no >= 1),
  created_at timestamptz not null default now()
);

create unique index if not exists uq_attempts_test_question
  on public.attempts (test_session_id, question_id)
  where test_session_id is not null;

-- 14. material_progress (Progres & Gamifikasi)
create table if not exists public.material_progress (
  student_id uuid not null references public.profiles(id) on delete cascade,
  material_id uuid not null references public.materials(id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (student_id, material_id)
);

-- 15. mission_progress (Progres & Gamifikasi)
create table if not exists public.mission_progress (
  student_id uuid not null references public.profiles(id) on delete cascade,
  mission_id uuid not null references public.missions(id) on delete cascade,
  status text not null default 'locked' check (status in ('locked', 'in_progress', 'completed')),
  best_score smallint not null default 0 check (best_score between 0 and 100),
  completed_at timestamptz null,
  primary key (student_id, mission_id)
);

-- 16. xp_transactions (Progres & Gamifikasi)
create table if not exists public.xp_transactions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  source_type text not null check (source_type in ('question', 'mission', 'material')),
  source_id uuid not null,
  xp int not null check (xp > 0),
  created_at timestamptz not null default now(),
  constraint uq_xp_source unique (student_id, source_type, source_id)
);

-- 17. badges (Progres & Gamifikasi)
create table if not exists public.badges (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text not null,
  criteria jsonb not null
);

-- 18. student_badges (Progres & Gamifikasi)
create table if not exists public.student_badges (
  student_id uuid not null references public.profiles(id) on delete cascade,
  badge_id uuid not null references public.badges(id) on delete cascade,
  earned_at timestamptz not null default now(),
  primary key (student_id, badge_id)
);

-- 19. chat_sessions (Chatbot & Operasional)
create table if not exists public.chat_sessions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  module_id uuid not null references public.modules(id) on delete cascade,
  question_id uuid null references public.questions(id) on delete set null,
  started_at timestamptz not null default now()
);

-- 20. chat_messages (Chatbot & Operasional)
create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.chat_sessions(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  topic_tag text null,
  tokens_in int not null default 0,
  tokens_out int not null default 0,
  provider text not null default 'groq' check (provider in ('groq', 'gemini', 'hint_only')),
  created_at timestamptz not null default now()
);

-- 21. ai_usage_daily (Chatbot & Operasional)
create table if not exists public.ai_usage_daily (
  day date not null,
  provider text not null,
  requests int not null default 0,
  tokens_total int not null default 0,
  primary key (day, provider)
);

-- 22. app_events (Chatbot & Operasional)
create table if not exists public.app_events (
  id uuid primary key default gen_random_uuid(),
  level text not null check (level in ('info', 'warn', 'error')),
  type text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Recommended indexes (PDF Section 17.4)
create index if not exists idx_attempts_student_question on public.attempts (student_id, question_id);
create index if not exists idx_attempts_test_session on public.attempts (test_session_id);
create index if not exists idx_xp_transactions_student on public.xp_transactions (student_id);
create index if not exists idx_chat_messages_session_created on public.chat_messages (session_id, created_at);
create index if not exists idx_chat_messages_topic_tag on public.chat_messages (topic_tag);
create index if not exists idx_profiles_cohort on public.profiles (cohort_id);
create index if not exists idx_questions_module_purpose_form_pair on public.questions (module_id, purpose, form, pair_key);
create index if not exists idx_materials_fts on public.materials using gin (to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(content, '')));
create index if not exists idx_app_events_type_created on public.app_events (type, created_at desc);
