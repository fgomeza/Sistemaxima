-- Q9.4: each user reads and writes only their own preferences (user_settings).
begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

select ok(
  not has_table_privilege('anon', 'public.user_settings', 'select'),
  'anon cannot read user_settings'
);

-- Founder (María) saves her own format.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.user_settings (auth_user_id, time_format)
    values ('a0000000-0000-4000-8000-000000000001', '12h')$$,
  'a user saves their own time format'
);
select is(
  (select time_format from public.user_settings where auth_user_id = 'a0000000-0000-4000-8000-000000000001'),
  '12h',
  'a user reads their own time format'
);
select throws_ok(
  $$insert into public.user_settings (auth_user_id, time_format)
    values ('a0000000-0000-4000-8000-000000000004', '12h')$$,
  '42501',
  null,
  'a user cannot save the format of another user'
);
select throws_ok(
  $$update public.user_settings set time_format = '25h'
    where auth_user_id = 'a0000000-0000-4000-8000-000000000001'$$,
  '23514',
  null,
  'only 24h or 12h are accepted'
);

-- Another founder (Fran) does not see or change María's row.
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
select is_empty('select * from public.user_settings', 'a user does not see the preferences of others');
update public.user_settings set time_format = '24h'
  where auth_user_id = 'a0000000-0000-4000-8000-000000000001';

select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select is(
  (select time_format from public.user_settings where auth_user_id = 'a0000000-0000-4000-8000-000000000001'),
  '12h',
  'a user cannot change the preferences of others'
);

-- A worker gets the same rule: their own row only.
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000005","role":"authenticated"}', true);
select is_empty('select * from public.user_settings', 'a worker does not see the preferences of others');

select * from finish();
rollback;
