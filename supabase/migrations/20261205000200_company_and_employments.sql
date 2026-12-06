-- Company (S-003) and employments (S-013). Employments hold pay, so they are founders-only.

create table public.company (
  id uuid primary key default gen_random_uuid(),
  -- A single row: the unique index on a constant keeps it that way.
  singleton boolean not null default true check (singleton),
  legal_name text not null,
  trade_name text,
  legal_id text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index company_singleton_key on public.company (singleton);
create trigger company_updated_at before update on public.company
  for each row execute function public.set_updated_at();

-- Pay terms of a person for a period. A change of terms closes one and opens another (glosario).
create table public.employments (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.people (id) on delete restrict,
  start_date date not null,
  end_date date,
  -- Q2.7: everyone earns per day; "mensual" is the pay frequency.
  daily_rate numeric(14, 2) not null check (daily_rate >= 0),
  currency text not null default 'CRC' check (currency in ('CRC', 'USD')),
  hours_per_day numeric(4, 2) not null default 8 check (hours_per_day > 0 and hours_per_day <= 12),
  fixed_days_per_week smallint check (fixed_days_per_week between 1 and 7),
  -- Q2.0: monthly on the 15th today; both kept in case it changes.
  pay_frequency text not null default 'mensual' check (pay_frequency in ('mensual', 'quincenal')),
  ccss_insured boolean not null default true,
  ins_insured boolean not null default true,
  -- 0 = domingo … 6 = sábado. Null until the rest day is confirmed (Q2.6).
  rest_weekday smallint check (rest_weekday between 0 and 6),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date is null or end_date >= start_date),
  -- One employment per person at any date.
  exclude using gist (
    person_id with =,
    daterange(start_date, end_date, '[]') with &&
  )
);
create index employments_person_idx on public.employments (person_id);
create trigger employments_updated_at before update on public.employments
  for each row execute function public.set_updated_at();

alter table public.company enable row level security;
alter table public.employments enable row level security;

create policy company_founders_all on public.company
  for all to authenticated using (public.is_founder()) with check (public.is_founder());
create policy employments_founders_all on public.employments
  for all to authenticated using (public.is_founder()) with check (public.is_founder());
