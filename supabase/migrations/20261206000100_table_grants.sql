-- Table privileges for signed-in users. Newer Supabase projects no longer grant them by default
-- on tables created in `public`, which made every query fail with "permission denied for table".
-- Privileges only open the door: RLS still decides the rows (founders only, see is_founder()).
-- `anon` gets nothing. Every new table needs its own grant in the migration that creates it.

grant usage on schema public to authenticated;

grant select, insert, update, delete on
  public.people,
  public.user_roles,
  public.company,
  public.employments,
  public.clients,
  public.jobs,
  public.job_workers,
  public.time_entries,
  public.holidays,
  public.payroll_rates,
  public.payroll_settings
to authenticated;

-- Older and local stacks still grant `anon` by default: take it away so all environments match.
revoke all on
  public.people,
  public.user_roles,
  public.company,
  public.employments,
  public.clients,
  public.jobs,
  public.job_workers,
  public.time_entries,
  public.holidays,
  public.payroll_rates,
  public.payroll_settings
from anon;

-- Explicit, in case the project's default privileges are also locked down for functions.
grant execute on function public.time_entry_range(date, time, time) to authenticated;
