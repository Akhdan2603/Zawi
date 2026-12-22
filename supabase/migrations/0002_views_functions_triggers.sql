-- Migration 0002: Helper functions, triggers, and analytical views
-- Strictly aligned with Section 17.3, 17.5 & Lampiran C of the Architecture PDF

-- 1. Role helper (SECURITY DEFINER to avoid recursive RLS evaluation)
create or replace function public.is_teacher() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'teacher'
  );
$$;

-- 2. Auto-create student profile on auth.users insert
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  generated_anon text;
begin
  generated_anon := 'S-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  insert into public.profiles (id, role, full_name, anon_code)
  values (
    new.id,
    'student',
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    generated_anon
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3. Protect sensitive columns on profiles from non-service_role updates
create or replace function public.protect_profile_columns() returns trigger
language plpgsql as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    if new.role is distinct from old.role
      or new.anon_code is distinct from old.anon_code
      or new.cohort_id is distinct from old.cohort_id then
      raise exception 'perubahan kolom dilindungi';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists trg_profiles_protect on public.profiles;
create trigger trg_profiles_protect
  before update on public.profiles
  for each row execute function public.protect_profile_columns();

-- 4. Protect cohort group_type once students are enrolled
create or replace function public.protect_cohort_group_type() returns trigger
language plpgsql as $$
begin
  if new.group_type is distinct from old.group_type then
    if exists (select 1 from public.profiles where cohort_id = old.id) then
      raise exception 'group_type tidak dapat diubah setelah ada siswa';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists trg_cohorts_protect_group_type on public.cohorts;
create trigger trg_cohorts_protect_group_type
  before update on public.cohorts
  for each row execute function public.protect_cohort_group_type();

-- 5. Block UPDATE / DELETE on locked test questions and their options/hints
create or replace function public.block_locked_question() returns trigger
language plpgsql as $$
begin
  if old.is_locked then
    raise exception 'soal terkunci';
  end if;
  return coalesce(new, old);
end $$;

drop trigger if exists trg_questions_locked on public.questions;
create trigger trg_questions_locked
  before update or delete on public.questions
  for each row execute function public.block_locked_question();

create or replace function public.block_locked_question_child() returns trigger
language plpgsql as $$
declare
  target_question_id uuid;
  locked_flag boolean;
begin
  target_question_id := coalesce(new.question_id, old.question_id);
  select is_locked into locked_flag from public.questions where id = target_question_id;
  if coalesce(locked_flag, false) then
    raise exception 'opsi atau hint soal terkunci tidak dapat diubah';
  end if;
  return coalesce(new, old);
end $$;

drop trigger if exists trg_question_options_locked on public.question_options;
create trigger trg_question_options_locked
  before insert or update or delete on public.question_options
  for each row execute function public.block_locked_question_child();

drop trigger if exists trg_question_hints_locked on public.question_hints;
create trigger trg_question_hints_locked
  before insert or update or delete on public.question_hints
  for each row execute function public.block_locked_question_child();

-- 6. Enforce posttest must follow submitted pretest and use opposite form
create or replace function public.validate_test_session_insert() returns trigger
language plpgsql as $$
declare
  pretest_form text;
  pretest_status text;
begin
  if new.type = 'posttest' then
    select form, status into pretest_form, pretest_status
    from public.test_sessions
    where student_id = new.student_id
      and module_id = new.module_id
      and type = 'pretest';

    if pretest_form is null or pretest_status <> 'submitted' then
      raise exception 'posttest memerlukan pretest selesai terlebih dahulu';
    end if;

    if new.form = pretest_form then
      raise exception 'form posttest harus berbeda dari form pretest';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists trg_test_sessions_validate on public.test_sessions;
create trigger trg_test_sessions_validate
  before insert on public.test_sessions
  for each row execute function public.validate_test_session_insert();

-- 7. Analytical Views (PDF Section 17.3 & Lampiran C)
create or replace view public.v_n_gain with (security_invoker = true) as
select
  p.id as student_id,
  p.anon_code,
  c.id as cohort_id,
  c.name as cohort_name,
  c.group_type,
  m.id as module_id,
  m.title as module_title,
  m.order_no as module_order,
  pre.form as pre_form,
  post.form as post_form,
  pre.score as pretest,
  post.score as posttest,
  case
    when pre.score < 100 then round((post.score - pre.score)::numeric / (100 - pre.score), 3)
    else null
  end as n_gain
from public.test_sessions pre
join public.test_sessions post
  on post.student_id = pre.student_id
  and post.module_id = pre.module_id
  and post.type = 'posttest'
  and post.status = 'submitted'
join public.profiles p
  on p.id = pre.student_id
  and p.role = 'student'
join public.cohorts c
  on c.id = p.cohort_id
join public.modules m
  on m.id = pre.module_id
where pre.type = 'pretest'
  and pre.status = 'submitted';

create or replace view public.v_user_level with (security_invoker = true) as
select
  p.id as student_id,
  coalesce(sum(x.xp), 0)::int as total_xp,
  (floor(sqrt(coalesce(sum(x.xp), 0) / 50.0))::int + 1) as level
from public.profiles p
left join public.xp_transactions x on x.student_id = p.id
where p.role = 'student'
group by p.id;

create or replace view public.v_indicator_scores with (security_invoker = true) as
select
  ts.id as test_session_id,
  ts.student_id,
  ts.module_id,
  ts.type as test_type,
  si.id as indicator_id,
  si.code as indicator_code,
  si.name as indicator_name,
  count(q.id)::int as total_questions,
  coalesce(sum(case when a.is_correct then 1 else 0 end), 0)::int as correct_count,
  case
    when count(q.id) > 0 then round((coalesce(sum(case when a.is_correct then 1 else 0 end), 0)::numeric / count(q.id)) * 100, 1)
    else 0
  end as pct_correct
from public.test_sessions ts
join public.questions q
  on q.module_id = ts.module_id
  and q.purpose = 'test'
  and q.form = ts.form
join public.science_indicators si
  on si.id = q.indicator_id
left join public.attempts a
  on a.test_session_id = ts.id
  and a.question_id = q.id
where ts.status = 'submitted'
group by ts.id, ts.student_id, ts.module_id, ts.type, si.id, si.code, si.name;

-- 8. Domain SQL Functions (PDF Section 17.3)
create or replace function public.fn_assign_form(p_student_id uuid, p_module_id uuid)
returns text
language plpgsql stable security definer set search_path = public as $$
declare
  pre_form text;
begin
  select form into pre_form
  from public.test_sessions
  where student_id = p_student_id
    and module_id = p_module_id
    and type = 'pretest';

  if pre_form = 'A' then
    return 'B';
  elsif pre_form = 'B' then
    return 'A';
  end if;

  if random() < 0.5 then
    return 'A';
  else
    return 'B';
  end if;
end $$;

create or replace function public.fn_can_start_test(
  p_student_id uuid,
  p_module_id uuid,
  p_type text
)
returns table(allowed boolean, reason text)
language plpgsql stable security definer set search_path = public as $$
declare
  v_cohort_id uuid;
  v_group_type text;
  v_opens timestamptz;
  v_closes timestamptz;
  v_existing_status text;
  v_pretest_status text;
  v_uncompleted_materials int;
  v_uncompleted_missions int;
begin
  if p_type not in ('pretest', 'posttest') then
    return query select false, 'Tipe tes tidak valid.';
    return;
  end if;

  select p.cohort_id, c.group_type
  into v_cohort_id, v_group_type
  from public.profiles p
  left join public.cohorts c on c.id = p.cohort_id
  where p.id = p_student_id;

  if v_cohort_id is null then
    return query select false, 'Pengguna umum tidak memiliki akses tes penelitian.';
    return;
  end if;

  select status into v_existing_status
  from public.test_sessions
  where student_id = p_student_id and module_id = p_module_id and type = p_type;

  if v_existing_status = 'submitted' then
    return query select false, 'Tes ini sudah diselesaikan dan tidak dapat diulang.';
    return;
  end if;

  select opens_at, closes_at into v_opens, v_closes
  from public.cohort_test_windows
  where cohort_id = v_cohort_id and module_id = p_module_id and type = p_type;

  if v_opens is null then
    return query select false, 'Jadwal tes belum dibuka oleh guru.';
    return;
  end if;

  if now() < v_opens or now() > v_closes then
    return query select false, 'Di luar jendela waktu tes yang ditetapkan guru.';
    return;
  end if;

  if p_type = 'posttest' then
    select status into v_pretest_status
    from public.test_sessions
    where student_id = p_student_id and module_id = p_module_id and type = 'pretest';

    if v_pretest_status is null or v_pretest_status <> 'submitted' then
      return query select false, 'Pretest modul ini harus diselesaikan terlebih dahulu.';
      return;
    end if;

    if v_group_type = 'treatment' then
      select count(*)::int into v_uncompleted_materials
      from public.materials mat
      where mat.module_id = p_module_id
        and mat.is_required = true
        and mat.is_visible = true
        and not exists (
          select 1 from public.material_progress mp
          where mp.student_id = p_student_id and mp.material_id = mat.id
        );

      select count(*)::int into v_uncompleted_missions
      from public.missions mis
      where mis.module_id = p_module_id
        and mis.is_required = true
        and not exists (
          select 1 from public.mission_progress mp
          where mp.student_id = p_student_id and mp.mission_id = mis.id and mp.status = 'completed'
        );

      if v_uncompleted_materials > 0 or v_uncompleted_missions > 0 then
        return query select false, 'Selesaikan seluruh materi dan misi wajib modul sebelum mengikuti posttest.';
        return;
      end if;
    end if;
  end if;

  return query select true, 'OK';
end $$;

create or replace function public.fn_award_xp(
  p_student_id uuid,
  p_source_type text,
  p_source_id uuid,
  p_xp int
)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  inserted_id uuid;
begin
  if p_xp <= 0 then
    return false;
  end if;

  insert into public.xp_transactions (student_id, source_type, source_id, xp)
  values (p_student_id, p_source_type, p_source_id, p_xp)
  on conflict (student_id, source_type, source_id) do nothing
  returning id into inserted_id;

  return inserted_id is not null;
end $$;

-- 9. Helper for lightweight PostgreSQL FTS RAG (PDF Lampiran C)
create or replace function public.fn_search_module_materials(
  p_module_id uuid,
  p_query text,
  p_limit int default 2
)
returns table(id uuid, title text, snippet text, is_visible boolean, rank real)
language sql stable security definer set search_path = public as $$
  select
    m.id,
    m.title,
    left(m.content, 1200) as snippet,
    m.is_visible,
    ts_rank(
      to_tsvector('simple', coalesce(m.title, '') || ' ' || coalesce(m.content, '')),
      plainto_tsquery('simple', coalesce(p_query, ''))
    ) as rank
  from public.materials m
  where m.module_id = p_module_id
    and to_tsvector('simple', coalesce(m.title, '') || ' ' || coalesce(m.content, '')) @@ plainto_tsquery('simple', coalesce(p_query, ''))
  order by m.is_visible asc, rank desc
  limit p_limit;
$$;
