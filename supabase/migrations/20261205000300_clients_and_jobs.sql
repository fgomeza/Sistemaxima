-- Clients (S-011), jobs and crews (S-014).

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  kind text not null default 'Cliente' check (kind in ('Cliente', 'Intermediario')),
  legal_id text,
  contact_name text,
  email text,
  phone text,
  is_active boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger clients_updated_at before update on public.clients
  for each row execute function public.set_updated_at();

-- Each visit to a client's site, scheduled or done (glosario).
create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete restrict,
  -- Owner of the site when the client is an intermediary.
  end_client_id uuid references public.clients (id) on delete restrict,
  title text not null check (length(trim(title)) > 0),
  description text,
  status text not null default 'programado' check (status in ('programado', 'realizado', 'cancelado')),
  scheduled_date date not null,
  start_time time,
  amount numeric(14, 2) check (amount is null or amount >= 0),
  currency text not null default 'CRC' check (currency in ('CRC', 'USD')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_client_id is null or end_client_id <> client_id)
);
create index jobs_client_idx on public.jobs (client_id);
create index jobs_scheduled_date_idx on public.jobs (scheduled_date);
create trigger jobs_updated_at before update on public.jobs
  for each row execute function public.set_updated_at();

-- Crew of a job.
create table public.job_workers (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete cascade,
  person_id uuid not null references public.people (id) on delete restrict,
  on_client_list boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (job_id, person_id)
);
create index job_workers_person_idx on public.job_workers (person_id);
create trigger job_workers_updated_at before update on public.job_workers
  for each row execute function public.set_updated_at();

alter table public.clients enable row level security;
alter table public.jobs enable row level security;
alter table public.job_workers enable row level security;

create policy clients_founders_all on public.clients
  for all to authenticated using (public.is_founder()) with check (public.is_founder());
create policy jobs_founders_all on public.jobs
  for all to authenticated using (public.is_founder()) with check (public.is_founder());
create policy job_workers_founders_all on public.job_workers
  for all to authenticated using (public.is_founder()) with check (public.is_founder());
