-- Dated payroll parameters (AGENTS.md: never hard-coded). The accountant validates the values
-- (docs/reglas-de-negocio/legislacion-laboral-cr.md, Anexo B).

-- Q2.6: loaded every year.
create table public.holidays (
  id uuid primary key default gen_random_uuid(),
  holiday_date date not null unique,
  name text not null,
  is_mandatory_paid boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger holidays_updated_at before update on public.holidays
  for each row execute function public.set_updated_at();

-- Q2.9: CCSS (patronal, obrera absorbed by the company per DR-023) and INS rates with dates.
create table public.payroll_rates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  payer text not null check (payer in ('patronal', 'obrera', 'ins')),
  rate_pct numeric(7, 4) not null check (rate_pct >= 0 and rate_pct <= 100),
  effective_from date not null,
  effective_to date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (effective_to is null or effective_to >= effective_from)
);
create trigger payroll_rates_updated_at before update on public.payroll_rates
  for each row execute function public.set_updated_at();

-- Jornada limits and multipliers. The row in force is the latest effective_from <= date.
create table public.payroll_settings (
  id uuid primary key default gen_random_uuid(),
  effective_from date not null unique,
  night_start time not null default '19:00',
  night_end time not null default '05:00',
  mixed_to_night_threshold_hours numeric(4, 2) not null default 3.5,
  daily_limit_diurna_hours numeric(4, 2) not null default 8,
  daily_limit_mixta_hours numeric(4, 2) not null default 7,
  daily_limit_nocturna_hours numeric(4, 2) not null default 6,
  weekly_limit_diurna_hours numeric(5, 2) not null default 48,
  weekly_limit_mixta_hours numeric(5, 2) not null default 42,
  weekly_limit_nocturna_hours numeric(5, 2) not null default 36,
  overtime_multiplier numeric(4, 2) not null default 1.5,
  holiday_multiplier numeric(4, 2) not null default 2,
  -- Pending validation (Q2.6): overtime on a holiday or rest day.
  holiday_overtime_multiplier numeric(4, 2) not null default 3,
  rest_day_multiplier numeric(4, 2) not null default 2,
  -- Anexo B #5: 'contrato' = daily_rate / hours_per_day; 'jornada' = daily_rate / jornada limit.
  hourly_rate_basis text not null default 'contrato' check (hourly_rate_basis in ('contrato', 'jornada')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger payroll_settings_updated_at before update on public.payroll_settings
  for each row execute function public.set_updated_at();

-- The legal defaults start the history; the accountant edits or adds rows.
insert into public.payroll_settings (effective_from, notes)
values ('2000-01-01', 'Valores del Código de Trabajo según docs; pendiente de validar con la contadora.');

alter table public.holidays enable row level security;
alter table public.payroll_rates enable row level security;
alter table public.payroll_settings enable row level security;

create policy holidays_founders_all on public.holidays
  for all to authenticated using (public.is_founder()) with check (public.is_founder());
create policy payroll_rates_founders_all on public.payroll_rates
  for all to authenticated using (public.is_founder()) with check (public.is_founder());
create policy payroll_settings_founders_all on public.payroll_settings
  for all to authenticated using (public.is_founder()) with check (public.is_founder());
