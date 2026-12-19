-- S-010 client quotes: numbering (DR-016), accept → job (R28, DR-019) and RLS.
begin;
create extension if not exists pgtap with schema extensions;

-- Logins by email: Neon assigns their ids per branch (ADR 0003), so tests never hard-code them.
create temp table logins as
  select split_part(email, '@', 1) as who, id from auth.users where email like '%@example.test';
grant select on logins to authenticated;
create function pg_temp.uid(who text) returns uuid language sql stable
  as $$ select id from pg_temp.logins l where l.who = uid.who $$;
create function pg_temp.sign_in(who text) returns text language sql
  as $$ select set_config('request.jwt.claims', json_build_object('sub', pg_temp.uid(who), 'role', 'authenticated')::text, true) $$;
select plan(16);

-- As a founder (María).
set local role authenticated;
select pg_temp.sign_in('maria');

insert into public.quotes (id, client_id, quote_date, currency, description)
values ('d0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', '2031-03-10', 'CRC', 'Limpieza de campanas');
insert into public.quotes (id, client_id, quote_date, currency)
values ('d0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000001', '2031-04-02', 'USD');
insert into public.quotes (id, client_id, quote_date, currency)
values ('d0000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000003', '2032-01-05', 'CRC');

select is((select quote_number from public.quotes where id = 'd0000000-0000-4000-8000-000000000001'), 'CT-31-01',
  'DR-016 the first quote of a year gets number 01');
select is((select quote_number from public.quotes where id = 'd0000000-0000-4000-8000-000000000002'), 'CT-31-02',
  'DR-016 the next quote gets the next number');
select is((select quote_number from public.quotes where id = 'd0000000-0000-4000-8000-000000000003'), 'CT-32-01',
  'DR-016 the sequence restarts every year (Q4.5)');
select is((select status from public.quotes where id = 'd0000000-0000-4000-8000-000000000001'), 'borrador',
  'a new quote starts as borrador');

select throws_ok(
  $$update public.quotes set quote_number = 'CT-31-99' where id = 'd0000000-0000-4000-8000-000000000001'$$,
  'P0001', null, 'DR-016 a quote number never changes'
);

-- Numbers are never reused, even after a deletion.
delete from public.quotes where id = 'd0000000-0000-4000-8000-000000000002';
insert into public.quotes (id, client_id, quote_date, currency)
values ('d0000000-0000-4000-8000-000000000004', 'c0000000-0000-4000-8000-000000000001', '2031-05-01', 'CRC');
select is((select quote_number from public.quotes where id = 'd0000000-0000-4000-8000-000000000004'), 'CT-31-03',
  'DR-016 a number is never reused');

select throws_ok(
  $$insert into public.quotes (client_id, end_client_id, quote_date, currency)
    values ('c0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', '2031-05-01', 'CRC')$$,
  '23514', null, 'DR-017 the end client differs from the client'
);

-- R28: accepting creates a scheduled job with the quote's client (DR-019).
select lives_ok(
  $$select public.accept_quote('d0000000-0000-4000-8000-000000000001', '2031-03-20', '19:00', 316400)$$,
  'R28 a founder can accept a quote and create its job'
);
select is((select status from public.quotes where id = 'd0000000-0000-4000-8000-000000000001'), 'aceptada',
  'R28 the quote becomes aceptada');
select results_eq(
  $$select client_id, status, scheduled_date, start_time, amount, currency, title
    from public.jobs where quote_id = 'd0000000-0000-4000-8000-000000000001'$$,
  $$values ('c0000000-0000-4000-8000-000000000001'::uuid, 'programado'::text, '2031-03-20'::date, '19:00'::time,
            316400.00::numeric(14,2), 'CRC'::text, 'Limpieza de campanas'::text)$$,
  'R28 + DR-019 the job takes the quote''s client, currency and description'
);
select lives_ok(
  $$select public.accept_quote('d0000000-0000-4000-8000-000000000001', '2031-06-20', null, null)$$,
  'Q8.2 an accepted quote can create another visit'
);
select is((select count(*)::int from public.jobs where quote_id = 'd0000000-0000-4000-8000-000000000001'), 2,
  'Q8.2 one quote, many jobs');

update public.quotes set status = 'rechazada' where id = 'd0000000-0000-4000-8000-000000000003';
select throws_ok(
  $$select public.accept_quote('d0000000-0000-4000-8000-000000000003', '2032-02-01', null, null)$$,
  'P0001', null, 'a rejected quote cannot be accepted'
);

-- Worker: sees nothing and cannot accept.
select pg_temp.sign_in('trabajador');
select is_empty('select * from public.quotes', 'worker sees no quotes');
select is_empty('select * from public.quote_items', 'worker sees no quote items');
select throws_ok(
  $$select public.accept_quote('d0000000-0000-4000-8000-000000000004', '2031-06-01', null, null)$$,
  'P0001', null, 'worker cannot accept a quote'
);

select * from finish();
rollback;
