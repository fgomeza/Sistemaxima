-- Q9.4: each user's own preferences, starting with the time format (12 or 24 h).
-- A personal setting, not company data: every signed-in user (founder now, worker from phase 7)
-- reads and writes only their own row. No row means the defaults (24 h).

create table public.user_settings (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null unique references auth.users (id) on delete cascade,
  time_format text not null default '24h' check (time_format in ('24h', '12h')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger user_settings_updated_at before update on public.user_settings
  for each row execute function public.set_updated_at();

alter table public.user_settings enable row level security;

create policy user_settings_own_select on public.user_settings
  for select to authenticated using (auth_user_id = (select auth.uid()));
create policy user_settings_own_insert on public.user_settings
  for insert to authenticated with check (auth_user_id = (select auth.uid()));
create policy user_settings_own_update on public.user_settings
  for update to authenticated
  using (auth_user_id = (select auth.uid()))
  with check (auth_user_id = (select auth.uid()));

-- Hosted Supabase no longer grants table privileges by default (AGENTS.md). No delete: a user
-- changes their preferences, they don't remove them.
grant select, insert, update on public.user_settings to authenticated;
revoke all on public.user_settings from anon;
