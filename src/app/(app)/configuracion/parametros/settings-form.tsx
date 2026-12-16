'use client';
import { Card, CardTitle } from '@/components/ui/card';
import { useFormAction } from '@/hooks/use-form-action';
import { Field, Input, Select, Textarea } from '@/components/ui/form';
import { TimeField } from '@/components/ui/time-field';
import { errorsOf, FormMessage, SubmitButton } from '@/components/ui/form-status';
import type { Database } from '@/server/database.types';
import { createPayrollSettings } from '@/server/actions/settings';

type Settings = Database['public']['Tables']['payroll_settings']['Row'];

const NUMBER_FIELDS: [keyof Settings, string][] = [
  ['mixed_to_night_threshold_hours', 'Horas nocturnas para que un turno mixto sea nocturno'],
  ['daily_limit_diurna_hours', 'Límite diario diurna (h)'],
  ['daily_limit_mixta_hours', 'Límite diario mixta (h)'],
  ['daily_limit_nocturna_hours', 'Límite diario nocturna (h)'],
  ['weekly_limit_diurna_hours', 'Límite semanal diurna (h)'],
  ['weekly_limit_mixta_hours', 'Límite semanal mixta (h)'],
  ['weekly_limit_nocturna_hours', 'Límite semanal nocturna (h)'],
  ['overtime_multiplier', 'Recargo de extras (×)'],
  ['holiday_multiplier', 'Recargo de feriado (×)'],
  ['holiday_overtime_multiplier', 'Recargo de extras en feriado o descanso (×)'],
  ['rest_day_multiplier', 'Recargo del día de descanso (×)'],
];

export function SettingsForm({ latest }: { latest?: Settings }) {
  const [state, action] = useFormAction(createPayrollSettings);
  const errors = errorsOf(state);
  return (
    <Card>
      <CardTitle>Nueva versión</CardTitle>
      <p className="mb-3 text-sm text-slate-600">Se guarda con una fecha de vigencia; los turnos anteriores siguen usando la versión de su fecha.</p>
      <form action={action} className="grid gap-4 sm:grid-cols-3">
        <Field label="Vigente desde" name="effective_from" errors={errors}>{(p) => <Input {...p} type="date" required />}</Field>
        <Field label="Inicio del horario nocturno" name="night_start" errors={errors}>{(p) => <TimeField {...p} label="Inicio del horario nocturno" defaultValue={latest?.night_start ?? '19:00'} required />}</Field>
        <Field label="Fin del horario nocturno" name="night_end" errors={errors}>{(p) => <TimeField {...p} label="Fin del horario nocturno" defaultValue={latest?.night_end ?? '05:00'} required />}</Field>
        {NUMBER_FIELDS.map(([name, label]) => (
          <Field key={name} label={label} name={name} errors={errors}>
            {(p) => <Input {...p} type="number" inputMode="decimal" step="0.01" min="0" defaultValue={latest ? Number(latest[name]) : ''} required />}
          </Field>
        ))}
        <Field label="Hora ordinaria de quien gana por día" name="hourly_rate_basis" errors={errors}>
          {(p) => (
            <Select {...p} defaultValue={latest?.hourly_rate_basis ?? 'contrato'}>
              <option value="contrato">Tarifa diaria / horas del contrato</option>
              <option value="jornada">Tarifa diaria / límite de la jornada</option>
            </Select>
          )}
        </Field>
        <Field label="Notas" name="notes" errors={errors} className="sm:col-span-3">{(p) => <Textarea {...p} />}</Field>
        <div className="flex items-center gap-3 sm:col-span-3">
          <SubmitButton>Guardar versión</SubmitButton>
          <FormMessage state={state} />
        </div>
      </form>
    </Card>
  );
}
