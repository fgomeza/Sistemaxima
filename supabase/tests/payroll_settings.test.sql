-- Payroll parameters: the ordinary hour of a day-rate worker depends on the jornada (Anexo B #5).
begin;
create extension if not exists pgtap with schema extensions;
select plan(2);

select is(
  (select hourly_rate_basis from public.payroll_settings where effective_from = '2000-01-01'),
  'jornada',
  'Anexo B #5: the starting parameters pay the hour by jornada (nocturna × 8/6, mixta × 8/7)'
);

select is(
  (select column_default from information_schema.columns
    where table_schema = 'public' and table_name = 'payroll_settings' and column_name = 'hourly_rate_basis'),
  '''jornada''::text',
  'Anexo B #5: new parameter rows default to the hour by jornada'
);

select * from finish();
rollback;
