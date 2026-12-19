-- Q9.4: each user reads and writes only their own preferences (user_settings).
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
select plan(8);

select ok(
  not has_table_privilege('anon', 'public.user_settings', 'select'),
  'anon cannot read user_settings'
);

-- Founder (María) saves her own format.
set local role authenticated;
select pg_temp.sign_in('maria');
select lives_ok(
  $$insert into public.user_settings (auth_user_id, time_format)
    values (pg_temp.uid('maria'), '12h')$$,
  'a user saves their own time format'
);
select is(
  (select time_format from public.user_settings where auth_user_id = pg_temp.uid('maria')),
  '12h',
  'a user reads their own time format'
);
select throws_ok(
  $$insert into public.user_settings (auth_user_id, time_format)
    values (pg_temp.uid('fran'), '12h')$$,
  '42501',
  null,
  'a user cannot save the format of another user'
);
select throws_ok(
  $$update public.user_settings set time_format = '25h'
    where auth_user_id = pg_temp.uid('maria')$$,
  '23514',
  null,
  'only 24h or 12h are accepted'
);

-- Another founder (Fran) does not see or change María's row.
select pg_temp.sign_in('fran');
select is_empty('select * from public.user_settings', 'a user does not see the preferences of others');
update public.user_settings set time_format = '24h'
  where auth_user_id = pg_temp.uid('maria');

select pg_temp.sign_in('maria');
select is(
  (select time_format from public.user_settings where auth_user_id = pg_temp.uid('maria')),
  '12h',
  'a user cannot change the preferences of others'
);

-- A worker gets the same rule: their own row only.
select pg_temp.sign_in('trabajador');
select is_empty('select * from public.user_settings', 'a worker does not see the preferences of others');

select * from finish();
rollback;
