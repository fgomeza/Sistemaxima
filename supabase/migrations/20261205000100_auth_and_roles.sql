-- Foundation: people, logins and roles (Q6.3, AR-004). RLS is on from the first migration.
-- Schema inferred from docs/ while docs/fuentes/HANDOFF.html is missing (see preguntas-y-supuestos).

create extension if not exists btree_gist with schema extensions;

-- Keeps updated_at current on every table.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Any individual of the company, founder or worker. A person may have no login (glosario).
create table public.people (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (length(trim(full_name)) > 0),
  short_name text,
  email text,
  phone text,
  -- AR-004: one login ↔ one person.
  auth_user_id uuid unique references auth.users (id) on delete set null,
  is_active boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index people_email_key on public.people (lower(email)) where email is not null;
create trigger people_updated_at before update on public.people
  for each row execute function public.set_updated_at();

-- Role per login. Workers get a row only from Phase 7 (AR-007, Q1.5).
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null unique references auth.users (id) on delete cascade,
  role text not null check (role in ('founder', 'worker')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger user_roles_updated_at before update on public.user_roles
  for each row execute function public.set_updated_at();

-- Read by every policy. SECURITY DEFINER so policies never recurse into user_roles' own RLS.
create or replace function public.is_founder()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles
    where auth_user_id = (select auth.uid()) and role = 'founder'
  );
$$;
revoke all on function public.is_founder() from public;
grant execute on function public.is_founder() to authenticated;

alter table public.people enable row level security;
alter table public.user_roles enable row level security;

create policy people_founders_all on public.people
  for all to authenticated using (public.is_founder()) with check (public.is_founder());
create policy user_roles_founders_all on public.user_roles
  for all to authenticated using (public.is_founder()) with check (public.is_founder());
