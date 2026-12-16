-- S-010 client quotes (handoff: quotes, quote_items confirmed) and jobs.quote_id (S-014).
-- First slice: quotes, items, status and "Aceptar y crear trabajo" (R28, reunión 7 dic 2026).
-- Estimates (DR-022), PDF (AR-005) and revisions (replaces_quote_id) come later.

-- DR-016: one counter per year (Q4.5), so a number is never reused even if a quote is deleted.
create table public.quote_number_counters (
  id uuid primary key default gen_random_uuid(),
  year integer not null unique check (year between 2000 and 2999),
  last_number integer not null default 0 check (last_number >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger quote_number_counters_updated_at before update on public.quote_number_counters
  for each row execute function public.set_updated_at();

create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  quote_number text not null unique,
  client_id uuid not null references public.clients (id) on delete restrict,
  -- Whose site, when the client is an intermediary (DR-017).
  end_client_id uuid references public.clients (id) on delete restrict,
  contact_name text,
  quote_date date not null,
  valid_until date,
  currency text not null default 'CRC' check (currency in ('CRC', 'USD')),
  vat_rate numeric(5, 2) not null default 13 check (vat_rate between 0 and 100),
  status text not null default 'borrador'
    check (status in ('borrador', 'enviada', 'aceptada', 'rechazada', 'reemplazada')),
  description text,
  terms text,
  follow_up_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_client_id is null or end_client_id <> client_id),
  check (valid_until is null or valid_until >= quote_date)
);
create index quotes_client_idx on public.quotes (client_id);
create index quotes_quote_date_idx on public.quotes (quote_date);
create trigger quotes_updated_at before update on public.quotes
  for each row execute function public.set_updated_at();

-- DR-016: number assigned at creation (CT-AA-NN), never changed.
create or replace function public.assign_quote_number()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  n integer;
  y integer := extract(year from new.quote_date)::integer;
begin
  if tg_op = 'UPDATE' then
    if new.quote_number is distinct from old.quote_number then
      raise exception 'DR-016: el número de una cotización no cambia.';
    end if;
    return new;
  end if;
  insert into public.quote_number_counters (year, last_number) values (y, 1)
  on conflict (year) do update set last_number = public.quote_number_counters.last_number + 1
  returning last_number into n;
  new.quote_number := 'CT-' || to_char(new.quote_date, 'YY') || '-' || case when n < 10 then '0' || n else n::text end;
  return new;
end;
$$;
create trigger quotes_number before insert or update on public.quotes
  for each row execute function public.assign_quote_number();

-- Lines of a client quote. Totals are derived (DR-015), never stored.
create table public.quote_items (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes (id) on delete cascade,
  line_number integer not null check (line_number > 0),
  description text not null check (length(trim(description)) > 0),
  quantity numeric(10, 2) not null default 1 check (quantity > 0),
  unit text,
  -- Before IVA. Negative on a discount line.
  unit_price numeric(14, 2) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (quote_id, line_number)
);
create trigger quote_items_updated_at before update on public.quote_items
  for each row execute function public.set_updated_at();

-- The accepted quote a job fulfils; one quote can cover many visits.
alter table public.jobs add column quote_id uuid references public.quotes (id) on delete restrict;
create index jobs_quote_idx on public.jobs (quote_id);

-- R28 / Q8.2: accept the quote and create one scheduled job from it, in one transaction.
-- DR-019: the job's client and end client are the quote's. Runs with the caller's rights (RLS).
create or replace function public.accept_quote(
  p_quote_id uuid,
  p_scheduled_date date,
  p_start_time time,
  p_amount numeric
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  q public.quotes;
  job_id uuid;
begin
  select * into q from public.quotes where id = p_quote_id for update;
  if not found then
    raise exception 'Cotización no encontrada.';
  end if;
  if q.status not in ('borrador', 'enviada', 'aceptada') then
    raise exception 'Una cotización % no se puede aceptar.', q.status;
  end if;
  update public.quotes set status = 'aceptada' where id = q.id and status <> 'aceptada';
  insert into public.jobs (quote_id, client_id, end_client_id, title, status, scheduled_date, start_time, amount, currency)
  values (q.id, q.client_id, q.end_client_id, coalesce(nullif(trim(q.description), ''), 'Cotización ' || q.quote_number),
          'programado', p_scheduled_date, p_start_time, p_amount, q.currency)
  returning id into job_id;
  return job_id;
end;
$$;

alter table public.quote_number_counters enable row level security;
alter table public.quotes enable row level security;
alter table public.quote_items enable row level security;

create policy quote_number_counters_founders_all on public.quote_number_counters
  for all to authenticated using (public.is_founder()) with check (public.is_founder());
create policy quotes_founders_all on public.quotes
  for all to authenticated using (public.is_founder()) with check (public.is_founder());
create policy quote_items_founders_all on public.quote_items
  for all to authenticated using (public.is_founder()) with check (public.is_founder());

grant select, insert, update, delete on public.quote_number_counters, public.quotes, public.quote_items to authenticated;
revoke all on public.quote_number_counters, public.quotes, public.quote_items from anon;
revoke execute on function public.accept_quote(uuid, date, time, numeric) from public, anon;
grant execute on function public.accept_quote(uuid, date, time, numeric) to authenticated;
