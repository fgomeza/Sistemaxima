'use client';
import { useActionState } from 'react';
import { Card } from '@/components/ui/card';
import { Checkbox, Field, Input } from '@/components/ui/form';
import { errorsOf, FormMessage, SubmitButton } from '@/components/ui/form-status';
import { createHoliday } from '@/server/actions/settings';

export function HolidayForm() {
  const [state, action] = useActionState(createHoliday, { status: 'idle' });
  const errors = errorsOf(state);
  return (
    <Card>
      <form action={action} className="grid gap-4 sm:grid-cols-4 sm:items-end">
        <Field label="Fecha" name="holiday_date" errors={errors}>{(p) => <Input {...p} type="date" required />}</Field>
        <Field label="Nombre" name="name" errors={errors} className="sm:col-span-2">{(p) => <Input {...p} required />}</Field>
        <Checkbox name="is_mandatory_paid" label="De pago obligatorio" defaultChecked />
        <div className="flex items-center gap-3 sm:col-span-4">
          <SubmitButton>Agregar feriado</SubmitButton>
          <FormMessage state={state} />
        </div>
      </form>
    </Card>
  );
}
