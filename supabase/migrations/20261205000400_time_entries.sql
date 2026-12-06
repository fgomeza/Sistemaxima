-- Hours worked per person and day, from the signed paper sheet (Q2.1, Q2.2, Q2.3).
-- Derived hours, jornada and overtime are computed in src/domain/payroll, never stored.

create table public.time_entries (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people (id) on delete restrict,
  -- Null for a day without a job (cleaning equipment, prospecting).
  job_id uuid references public.jobs (id) on delete set null,
  -- The date the shift started; end_time < start_time means it ends the next day (Q2.3).
  work_date date not null,
  start_time time,
  end_time time,
  break_minutes integer not null default 0 check (break_minutes between 0 and 720),
  -- Only for days without times (e.g. historical loads).
  hours numeric(5, 2) check (hours is null or (hours > 0 and hours <= 24)),
  -- Hours that make up for an absence (Q2.11).
  is_make_up boolean not null default false,
  notes text,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (start_time is not null and end_time is not null and start_time <> end_time and hours is null)
    or (start_time is null and end_time is null and hours is not null)
  )
);
create index time_entries_person_date_idx on public.time_entries (person_id, work_date);
create index time_entries_job_idx on public.time_entries (job_id);
create trigger time_entries_updated_at before update on public.time_entries
  for each row execute function public.set_updated_at();

-- Absolute interval of a timed entry, for the overlap check.
create or replace function public.time_entry_range(work_date date, start_time time, end_time time)
returns tstzrange
language sql
immutable
set search_path = ''
as $$
  select case
    when start_time is null or end_time is null then null
    else tstzrange(
      (work_date + start_time) at time zone 'America/Costa_Rica',
      (work_date + end_time + case when end_time <= start_time then interval '1 day' else interval '0' end)
        at time zone 'America/Costa_Rica',
      '[)'
    )
  end;
$$;

-- A person cannot be in two timed shifts at once.
alter table public.time_entries add constraint time_entries_no_overlap
  exclude using gist (
    person_id with =,
    public.time_entry_range(work_date, start_time, end_time) with &&
  ) where (start_time is not null);

alter table public.time_entries enable row level security;
create policy time_entries_founders_all on public.time_entries
  for all to authenticated using (public.is_founder()) with check (public.is_founder());
