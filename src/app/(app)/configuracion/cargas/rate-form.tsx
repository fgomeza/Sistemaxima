'use client';
import { useActionState } from 'react';
import { Card } from '@/components/ui/card';
import { Field, Input, Select } from '@/components/ui/form';
import { errorsOf, FormMessage, SubmitButton } from '@/components/ui/form-status';
import { createPayrollRate } from '@/server/actions/settings';

export function RateForm() {
  const [state, action] = useActionState(createPayrollRate, { status: 'idle' });
  const errors = errorsOf(state);
  return (
    <Card>
      <form action={action} className="grid gap-4 sm:grid-cols-3">
        <Field label="Nombre" name="name" errors={errors} hint="P. ej. SEM patronal, IVM obrero.">{(p) => <Input {...p} required />}</Field>
        <Field label="Quién la paga" name="payer" errors={errors}>
          {(p) => (
            <Select {...p} defaultValue="patronal">
              <option value="patronal">CCSS patronal</option>
              <option value="obrera">CCSS obrera (absorbida)</option>
              <option value="ins">INS</option>
            </Select>
          )}
        </Field>
        <Field label="Tasa (%)" name="rate_pct" errors={errors}>{(p) => <Input {...p} type="number" inputMode="decimal" min="0" max="100" step="0.0001" required />}</Field>
        <Field label="Desde" name="effective_from" errors={errors}>{(p) => <Input {...p} type="date" required />}</Field>
        <Field label="Hasta (opcional)" name="effective_to" errors={errors}>{(p) => <Input {...p} type="date" />}</Field>
        <Field label="Notas" name="notes" errors={errors}>{(p) => <Input {...p} />}</Field>
        <div className="flex items-center gap-3 sm:col-span-3">
          <SubmitButton>Agregar tasa</SubmitButton>
          <FormMessage state={state} />
        </div>
      </form>
    </Card>
  );
}
