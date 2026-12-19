-- RLS: founders see everything; workers and anonymous requests see nothing (AGENTS.md).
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
select plan(39);

-- Every public table has RLS enabled.
select is(
  (select count(*)::int from pg_tables where schemaname = 'public' and not rowsecurity),
  0,
  'every public table has RLS enabled'
);

-- Signed-in users have table privileges (RLS decides the rows); anon has none.
select ok(
  (select bool_and(has_table_privilege('authenticated', format('public.%I', tablename), 'select'))
     and not bool_or(has_table_privilege('anon', format('public.%I', tablename), 'select'))
   from pg_tables where schemaname = 'public'),
  'authenticated can query every public table and anon cannot'
);

-- Neon: pg_session_jwt must load when each connection starts, or the first request on a new
-- connection loses its identity (ADR 0003). Supabase has no pg_session_jwt and passes trivially.
select ok(
  not exists (select from pg_extension where extname = 'pg_session_jwt')
    or exists (select from pg_event_trigger where evtname = 'load_session_jwt' and evtevent = 'login' and evtenabled <> 'D'),
  'Neon: a login event trigger loads pg_session_jwt on every new connection'
);

-- Founder (María).
set local role authenticated;
select pg_temp.sign_in('maria');
select ok(public.is_founder(), 'founder: is_founder() is true');
select isnt_empty('select * from public.people', 'founder sees people');
select isnt_empty('select * from public.employments', 'founder sees employments');
select isnt_empty('select * from public.time_entries', 'founder sees time entries');
select isnt_empty('select * from public.payroll_rates', 'founder sees payroll rates');
select isnt_empty('select * from public.jobs', 'founder sees jobs');
select lives_ok(
  $$insert into public.clients (name) values ('Cliente de prueba RLS')$$,
  'founder can insert a client'
);

select throws_ok('select email from auth.users', '42501', null, 'founder: the API cannot read the logins table (everyone''s email)');

-- A signed-in login with no role yet (e.g. a new login before its role is saved).
select set_config('request.jwt.claims', json_build_object('sub', gen_random_uuid(), 'role', 'authenticated')::text, true);
select ok(not public.is_founder(), 'a login with no role: is_founder() is false');
select is_empty('select * from public.people', 'a login with no role sees no people');
select is_empty('select * from public.employments', 'a login with no role sees no employments (salaries)');

-- Worker.
select pg_temp.sign_in('trabajador');
select ok(not public.is_founder(), 'worker: is_founder() is false');
select is_empty('select * from public.people', 'worker sees no people');
select is_empty('select * from public.user_roles', 'worker sees no roles');
select is_empty('select * from public.company', 'worker sees no company');
select is_empty('select * from public.employments', 'worker sees no employments (salaries)');
select is_empty('select * from public.clients', 'worker sees no clients');
select is_empty('select * from public.jobs', 'worker sees no jobs');
select is_empty('select * from public.job_workers', 'worker sees no crews');
select is_empty('select * from public.time_entries', 'worker sees no time entries');
select is_empty('select * from public.holidays', 'worker sees no holidays');
select is_empty('select * from public.payroll_rates', 'worker sees no payroll rates');
select is_empty('select * from public.payroll_settings', 'worker sees no payroll settings');
select throws_ok(
  $$insert into public.clients (name) values ('Intento de trabajador')$$,
  '42501', null, 'worker cannot insert'
);
select throws_ok(
  $$insert into public.user_roles (auth_user_id, role) values (pg_temp.uid('trabajador'), 'founder')$$,
  '42501', null, 'worker cannot grant itself the founder role'
);
select throws_ok('select email from auth.users', '42501', null, 'worker cannot read the logins table');

-- Anonymous.
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok('select * from public.people', '42501', null, 'anon cannot read people');
select throws_ok('select * from public.employments', '42501', null, 'anon cannot read employments');
select throws_ok('select * from public.time_entries', '42501', null, 'anon cannot read time entries');
select throws_ok('select * from public.clients', '42501', null, 'anon cannot read clients');
select throws_ok('select * from public.jobs', '42501', null, 'anon cannot read jobs');
select throws_ok('select * from public.payroll_rates', '42501', null, 'anon cannot read payroll rates');
select throws_ok(
  $$insert into public.clients (name) values ('Intento anónimo')$$,
  '42501', null, 'anon cannot insert'
);
select throws_ok('select public.is_founder()', '42501', null, 'anon cannot call is_founder()');
select throws_ok('select email from auth.users', '42501', null, 'anon cannot read the logins table');

-- Data rules.
reset role;
select throws_ok(
  $$insert into public.time_entries (person_id, work_date, start_time, end_time)
    values ('b0000000-0000-4000-8000-000000000005', '2026-11-20', '23:00', '01:00')$$,
  '23P01', null, 'a person cannot have two overlapping shifts (crossing midnight)'
);

select * from finish();
rollback;
