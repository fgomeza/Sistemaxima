-- Anexo B #5, answered by Fran with his "Salarios Jornadas" sheet: the ordinary hour of a
-- day-rate worker is the daily rate / the jornada limit, so the same daily pay covers a shorter
-- jornada (nocturna hour = diurna hour × 8/6, mixta × 8/7). This changes the payroll report and
-- the labour cost of jobs. Only the starting row changes if nobody has edited it yet; rows added
-- later on Configuración › Parámetros keep their own value.

alter table public.payroll_settings alter column hourly_rate_basis set default 'jornada';

update public.payroll_settings
set hourly_rate_basis = 'jornada'
where effective_from = '2000-01-01' and hourly_rate_basis = 'contrato';
