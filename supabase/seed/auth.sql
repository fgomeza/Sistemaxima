-- Local Supabase only: the fictitious logins of seed/data.sql. Runs after data.sql
-- (supabase/config.jsonc). Neon creates the same logins from seed/logins.json (ADR 0003).
-- EVERYTHING HERE IS FICTITIOUS (AGENTS.md).

-- Founders' logins (enable_signup is off, so the users must exist to receive a code).
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select
  '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email, '',
  now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''
from (values
  ('a0000000-0000-4000-8000-000000000001'::uuid, 'maria@example.test'),
  ('a0000000-0000-4000-8000-000000000002'::uuid, 'mayu@example.test'),
  ('a0000000-0000-4000-8000-000000000003'::uuid, 'alex@example.test'),
  ('a0000000-0000-4000-8000-000000000004'::uuid, 'fran@example.test'),
  -- A worker login, only to test that RLS hides everything from workers.
  ('a0000000-0000-4000-8000-000000000005'::uuid, 'trabajador@example.test')
) as u (id, email);

insert into auth.identities (id, user_id, provider_id, provider, identity_data, created_at, updated_at, last_sign_in_at)
select gen_random_uuid(), id, id::text, 'email',
  jsonb_build_object('sub', id::text, 'email', email, 'email_verified', true), now(), now(), now()
from auth.users where email like '%@example.test';

insert into public.user_roles (auth_user_id, role) values
  ('a0000000-0000-4000-8000-000000000001', 'founder'),
  ('a0000000-0000-4000-8000-000000000002', 'founder'),
  ('a0000000-0000-4000-8000-000000000003', 'founder'),
  ('a0000000-0000-4000-8000-000000000004', 'founder'),
  ('a0000000-0000-4000-8000-000000000005', 'worker');

-- Link each login to its person by email (AR-004).
update public.people p set auth_user_id = u.id
from auth.users u
where lower(p.email) = lower(u.email) and u.email like '%@example.test';
