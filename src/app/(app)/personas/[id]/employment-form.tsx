'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox, Field, Input, Select, Textarea } from '@/components/ui/form';
import { errorsOf, FormMessage, SubmitButton } from '@/components/ui/form-status';
import { useFormAction } from '@/hooks/use-form-action';
import { WEEKDAYS } from '@/lib/format';
import { closeEmployment, createEmployment } from '@/server/actions/people';

export function EmploymentForm({ personId }: { personId: string }) {
  const [open, setOpen] = useState(false);
  // Closes on success, like the page reload used to.
  const [state, action] = useFormAction(createEmployment, () => setOpen(false));
  const errors = errorsOf(state);
  if (!open) {
    return (
      <div className="space-y-2">
        <FormMessage state={state} />
        <Button variant="secondary" onClick={() => setOpen(true)}>
          Agregar contratación
        </Button>
      </div>
    );
  }
  return (
    <form action={action} className="grid gap-4 rounded-lg border border-slate-200 p-4 sm:grid-cols-3">
      <input type="hidden" name="person_id" value={personId} />
      <Field label="Desde" name="start_date" errors={errors}>
        {(p) => <Input {...p} type="date" required />}
      </Field>
      <Field label="Hasta (opcional)" name="end_date" errors={errors}>
        {(p) => <Input {...p} type="date" />}
      </Field>
      <Field label="Tarifa diaria" name="daily_rate" errors={errors}>
        {(p) => <Input {...p} type="number" inputMode="decimal" min="0" step="0.01" required />}
      </Field>
      <Field label="Moneda" name="currency" errors={errors}>
        {(p) => (
          <Select {...p} defaultValue="CRC">
            <option value="CRC">Colones (CRC)</option>
            <option value="USD">Dólares (USD)</option>
          </Select>
        )}
      </Field>
      <Field label="Horas por día" name="hours_per_day" errors={errors}>
        {(p) => <Input {...p} type="number" inputMode="decimal" min="1" max="12" step="0.5" defaultValue="8" required />}
      </Field>
      <Field label="Días fijos por semana" name="fixed_days_per_week" errors={errors}>
        {(p) => <Input {...p} type="number" inputMode="numeric" min="1" max="7" />}
      </Field>
      <Field label="Frecuencia de pago" name="pay_frequency" errors={errors}>
        {(p) => (
          <Select {...p} defaultValue="mensual">
            <option value="mensual">Mensual</option>
            <option value="quincenal">Quincenal</option>
          </Select>
        )}
      </Field>
      <Field label="Día de descanso" name="rest_weekday" errors={errors} hint="Si se trabaja, se paga doble.">
        {(p) => (
          <Select {...p} defaultValue="">
            <option value="">Sin definir</option>
            {WEEKDAYS.map((d, i) => (
              <option key={d} value={i}>
                {d}
              </option>
            ))}
          </Select>
        )}
      </Field>
      <div className="flex flex-col justify-end">
        <Checkbox name="ccss_insured" label="Asegurado en la CCSS" defaultChecked />
        <Checkbox name="ins_insured" label="Póliza del INS" defaultChecked />
      </div>
      <Field label="Notas" name="notes" errors={errors} className="sm:col-span-3">
        {(p) => <Textarea {...p} />}
      </Field>
      <div className="flex items-center gap-3 sm:col-span-3">
        <SubmitButton>Guardar contratación</SubmitButton>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
          Cancelar
        </Button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}

export function CloseEmploymentForm({ id }: { id: string }) {
  const [state, action] = useFormAction(closeEmployment);
  return (
    <form action={action} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="id" value={id} />
      <label className="text-sm">
        <span className="block text-slate-600">Cerrar el</span>
        <Input type="date" name="end_date" required className="h-9" />
      </label>
      <SubmitButton size="sm" variant="secondary">
        Cerrar
      </SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}
