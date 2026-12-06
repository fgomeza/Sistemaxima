-- Local development data. EVERYTHING HERE IS FICTITIOUS: no real cédulas, phones, accounts or
-- rates (AGENTS.md). Holidays and rates must be loaded and checked by the accountant in production.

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

insert into public.company (legal_name, trade_name, legal_id, notes)
values ('Innovaxima S.A.', 'Limpieza Máxima', '3-000-000000', 'Cédula jurídica ficticia.');

insert into public.people (id, full_name, short_name, email, auth_user_id) values
  ('b0000000-0000-4000-8000-000000000001', 'María Socia Ejemplo', 'María', 'maria@example.test', 'a0000000-0000-4000-8000-000000000001'),
  ('b0000000-0000-4000-8000-000000000002', 'Mayu Socia Ejemplo', 'Mayu', 'mayu@example.test', 'a0000000-0000-4000-8000-000000000002'),
  ('b0000000-0000-4000-8000-000000000003', 'Alex Socio Ejemplo', 'Alex', 'alex@example.test', 'a0000000-0000-4000-8000-000000000003'),
  ('b0000000-0000-4000-8000-000000000004', 'Fran Socio Ejemplo', 'Fran', 'fran@example.test', 'a0000000-0000-4000-8000-000000000004'),
  ('b0000000-0000-4000-8000-000000000005', 'Trabajador Uno Ejemplo', 'Uno', 'trabajador@example.test', 'a0000000-0000-4000-8000-000000000005'),
  ('b0000000-0000-4000-8000-000000000006', 'Trabajador Dos Ejemplo', 'Dos', null, null);

insert into public.employments (person_id, start_date, daily_rate, currency, hours_per_day, pay_frequency, rest_weekday) values
  ('b0000000-0000-4000-8000-000000000003', '2025-01-01', 20000, 'CRC', 8, 'mensual', 0),
  ('b0000000-0000-4000-8000-000000000005', '2025-06-01', 16000, 'CRC', 8, 'mensual', 0),
  ('b0000000-0000-4000-8000-000000000006', '2026-01-15', 15000, 'CRC', 8, 'mensual', null);

insert into public.clients (id, name, kind, contact_name, email) values
  ('c0000000-0000-4000-8000-000000000001', 'Planta Ejemplo – Sede Norte', 'Cliente', 'Contacto Uno', 'compras@example.test'),
  ('c0000000-0000-4000-8000-000000000002', 'Intermediario Ejemplo S.A.', 'Intermediario', 'Contacto Dos', 'ops@example.test'),
  ('c0000000-0000-4000-8000-000000000003', 'Restaurante Ejemplo', 'Cliente', null, null);

insert into public.jobs (id, client_id, end_client_id, title, status, scheduled_date, start_time, amount, currency) values
  ('d0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', null, 'Limpieza de tanques', 'realizado', '2026-11-03', '07:00', 850000, 'CRC'),
  ('d0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000003', 'Campanas de cocina', 'realizado', '2026-11-20', '20:00', 1200, 'USD'),
  ('d0000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000001', null, 'Visita trimestral', 'programado', '2026-12-10', '07:00', 850000, 'CRC');

insert into public.job_workers (job_id, person_id, on_client_list) values
  ('d0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000003', true),
  ('d0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000005', true),
  ('d0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000005', false),
  ('d0000000-0000-4000-8000-000000000002', 'b0000000-0000-4000-8000-000000000006', false),
  ('d0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000005', false);

insert into public.time_entries (person_id, job_id, work_date, start_time, end_time, break_minutes, hours, notes) values
  ('b0000000-0000-4000-8000-000000000003', 'd0000000-0000-4000-8000-000000000001', '2026-11-03', '07:00', '17:00', 60, null, null),
  ('b0000000-0000-4000-8000-000000000005', 'd0000000-0000-4000-8000-000000000001', '2026-11-03', '07:00', '17:00', 60, null, null),
  -- Night job that crosses midnight (Q2.3).
  ('b0000000-0000-4000-8000-000000000005', 'd0000000-0000-4000-8000-000000000002', '2026-11-20', '20:00', '04:00', 0, null, null),
  ('b0000000-0000-4000-8000-000000000006', 'd0000000-0000-4000-8000-000000000002', '2026-11-20', '20:00', '04:00', 0, null, null),
  ('b0000000-0000-4000-8000-000000000006', null, '2026-11-21', null, null, 0, 4, 'Limpieza de equipo');

-- Costa Rica holidays 2026 for development; the list must be checked every year (Q2.6).
insert into public.holidays (holiday_date, name, is_mandatory_paid) values
  ('2026-01-01', 'Año Nuevo', true),
  ('2026-04-02', 'Jueves Santo', true),
  ('2026-04-03', 'Viernes Santo', true),
  ('2026-04-11', 'Día de Juan Santamaría', true),
  ('2026-05-01', 'Día del Trabajador', true),
  ('2026-07-25', 'Anexión del Partido de Nicoya', true),
  ('2026-08-02', 'Virgen de los Ángeles', false),
  ('2026-08-15', 'Día de la Madre', true),
  ('2026-08-31', 'Día de la Persona Negra', false),
  ('2026-09-15', 'Día de la Independencia', true),
  ('2026-12-01', 'Abolición del Ejército', false),
  ('2026-12-25', 'Navidad', true);

-- Fictitious rates: the accountant loads the real ones (Q2.9).
insert into public.payroll_rates (name, payer, rate_pct, effective_from, notes) values
  ('CCSS patronal (ficticio)', 'patronal', 26.00, '2025-01-01', 'Valor ficticio de desarrollo.'),
  ('CCSS obrera absorbida (ficticio)', 'obrera', 10.00, '2025-01-01', 'Valor ficticio de desarrollo.'),
  ('INS riesgos del trabajo (ficticio)', 'ins', 1.50, '2025-01-01', 'Valor ficticio de desarrollo.');
