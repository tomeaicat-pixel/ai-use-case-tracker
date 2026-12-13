-- =============================================================================
-- AI Use-Case Tracker: initial schema, triggers and Row Level Security
-- Spec: _specs/database-schema-rls.md
--
-- Run once in the Supabase SQL editor on a fresh project.
--
-- Permission model
--   * RLS decides WHICH ROWS a user can see and change.
--   * BEFORE triggers decide WHICH COLUMNS may change (status, manager_comment,
--     role), because RLS cannot restrict individual columns.
--   * Requests without a logged-in user (auth.uid() is null), i.e. the Supabase
--     dashboard and SQL editor, are not restricted by the triggers. That is how
--     the project owner assigns the manager role and loads sample data.
--     API requests with the anon key and no login are still blocked by RLS.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. Tables
-- -----------------------------------------------------------------------------

create table public.departments (
  id   uuid primary key default gen_random_uuid(),
  name text not null unique check (length(trim(name)) > 0)
);

create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  full_name     text not null,
  department_id uuid references public.departments (id) on delete set null,
  role          text not null default 'employee' check (role in ('employee', 'manager')),
  created_at    timestamptz not null default now()
);

create table public.use_cases (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title                text not null check (length(trim(title)) > 0),
  problem              text not null check (length(trim(problem)) > 0),
  ai_tool              text not null check (ai_tool in ('ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other')),
  -- No "on delete" action: a department that still has use cases cannot be deleted.
  department_id        uuid not null references public.departments (id),
  hours_saved_per_week numeric not null default 0 check (hours_saved_per_week >= 0),
  status               text not null default 'Idea' check (status in ('Idea', 'Testing', 'In use', 'Rejected')),
  manager_comment      text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create index use_cases_user_id_idx       on public.use_cases (user_id);
create index use_cases_status_idx        on public.use_cases (status);
create index use_cases_department_id_idx on public.use_cases (department_id);
create index profiles_department_id_idx  on public.profiles (department_id);


-- -----------------------------------------------------------------------------
-- 2. Seed departments
-- -----------------------------------------------------------------------------

insert into public.departments (name)
values ('Sales'), ('Marketing'), ('Finance'), ('HR'), ('IT')
on conflict (name) do nothing;


-- -----------------------------------------------------------------------------
-- 3. Helper: is the current user a manager?
--    SECURITY DEFINER so it reads profiles without going through RLS. Without
--    this, the profiles policies would call themselves endlessly.
-- -----------------------------------------------------------------------------

create or replace function public.is_manager()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'manager'
  );
$$;

revoke execute on function public.is_manager() from public, anon;
grant  execute on function public.is_manager() to authenticated;


-- -----------------------------------------------------------------------------
-- 4. Create a profile automatically on sign-up
--    Reads full_name and department_id from the sign-up metadata
--    (supabase.auth.signUp({ options: { data: { full_name, department_id } } })).
--    Role is ALWAYS 'employee'; any role in the metadata is ignored.
--    Bad or missing data never makes the sign-up fail.
-- -----------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_full_name     text;
  v_department_id uuid;
begin
  v_full_name := nullif(trim(new.raw_user_meta_data ->> 'full_name'), '');
  if v_full_name is null then
    v_full_name := nullif(split_part(coalesce(new.email, ''), '@', 1), '');
  end if;
  if v_full_name is null then
    v_full_name := 'User';
  end if;

  begin
    v_department_id := (new.raw_user_meta_data ->> 'department_id')::uuid;
  exception when invalid_text_representation then
    v_department_id := null;
  end;

  if v_department_id is not null
     and not exists (select 1 from public.departments where id = v_department_id) then
    v_department_id := null;
  end if;

  insert into public.profiles (id, full_name, department_id, role)
  values (new.id, v_full_name, v_department_id, 'employee');

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- -----------------------------------------------------------------------------
-- 5. Nobody can change a role through the API (including their own).
-- -----------------------------------------------------------------------------

create or replace function public.protect_profile_role()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if auth.uid() is null then
    return new;  -- dashboard / SQL editor: allowed
  end if;

  if new.role is distinct from old.role then
    raise exception 'You are not allowed to change a role'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

create trigger protect_profile_role
  before update on public.profiles
  for each row execute function public.protect_profile_role();


-- -----------------------------------------------------------------------------
-- 6. Column rules for use_cases
--    INSERT: the author is always the caller; non-managers always start at
--            status 'Idea' with no manager comment.
--    UPDATE: nobody can change the author or created_at;
--            non-managers cannot change status or manager_comment;
--            managers can change only status and manager_comment on use cases
--            that are not their own.
-- -----------------------------------------------------------------------------

create or replace function public.protect_use_case_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_uid        uuid := auth.uid();
  v_is_manager boolean;
begin
  if v_uid is null then
    return new;  -- dashboard / SQL editor: allowed (sample data)
  end if;

  v_is_manager := public.is_manager();

  if tg_op = 'INSERT' then
    new.user_id := v_uid;
    if not v_is_manager then
      new.status          := 'Idea';
      new.manager_comment := null;
    end if;
    return new;
  end if;

  -- UPDATE
  if new.user_id is distinct from old.user_id then
    raise exception 'The author of a use case cannot be changed'
      using errcode = '42501';
  end if;

  new.created_at := old.created_at;

  if not v_is_manager
     and (new.status          is distinct from old.status
       or new.manager_comment is distinct from old.manager_comment) then
    raise exception 'Only a manager can change the status or the manager comment'
      using errcode = '42501';
  end if;

  if v_is_manager
     and old.user_id <> v_uid
     and (new.title                is distinct from old.title
       or new.problem              is distinct from old.problem
       or new.ai_tool              is distinct from old.ai_tool
       or new.department_id        is distinct from old.department_id
       or new.hours_saved_per_week is distinct from old.hours_saved_per_week) then
    raise exception 'Managers can only change the status and the comment of other users'' use cases'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

create trigger protect_use_case_fields
  before insert or update on public.use_cases
  for each row execute function public.protect_use_case_fields();


-- -----------------------------------------------------------------------------
-- 7. Keep updated_at current
-- -----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger set_updated_at
  before update on public.use_cases
  for each row execute function public.set_updated_at();


-- -----------------------------------------------------------------------------
-- 8. Table privileges for the Data API
--    The project does not grant API access to new tables automatically, so we
--    grant only what the app needs. RLS (below) then limits the rows.
-- -----------------------------------------------------------------------------

grant usage on schema public to anon, authenticated;

grant select                         on public.departments to anon, authenticated;
grant select, update                 on public.profiles    to authenticated;
grant select, insert, update, delete on public.use_cases   to authenticated;


-- -----------------------------------------------------------------------------
-- 9. Row Level Security
--    No policy for an action = that action is denied.
-- -----------------------------------------------------------------------------

alter table public.departments enable row level security;
alter table public.profiles    enable row level security;
alter table public.use_cases   enable row level security;

-- departments: everyone (also logged-out, for the sign-up dropdown) can read.
-- No insert / update / delete policies: changed only in the dashboard.
create policy "departments: anyone can read"
  on public.departments for select
  to anon, authenticated
  using (true);

-- profiles: read own, managers read all (for author names). Update own only;
-- the role column is protected by the trigger above. Insert happens through
-- the sign-up trigger. No delete.
create policy "profiles: read own or manager reads all"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()) or (select public.is_manager()));

create policy "profiles: update own"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- use_cases
create policy "use_cases: read own or manager reads all"
  on public.use_cases for select
  to authenticated
  using (user_id = (select auth.uid()) or (select public.is_manager()));

create policy "use_cases: create own"
  on public.use_cases for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "use_cases: update own or manager updates any"
  on public.use_cases for update
  to authenticated
  using (user_id = (select auth.uid()) or (select public.is_manager()))
  with check (user_id = (select auth.uid()) or (select public.is_manager()));

create policy "use_cases: delete own"
  on public.use_cases for delete
  to authenticated
  using (user_id = (select auth.uid()));
