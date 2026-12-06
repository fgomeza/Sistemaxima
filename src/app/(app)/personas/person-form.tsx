'use client';
import { useActionState } from 'react';
import { Card } from '@/components/ui/card';
import { Checkbox, Field, Input, Textarea } from '@/components/ui/form';
import { errorsOf, FormMessage, SubmitButton } from '@/components/ui/form-status';
import type { Database } from '@/server/database.types';
import type { ActionState } from '@/server/forms';

type Person = Database['public']['Tables']['people']['Row'];

export function PersonForm({
  person,
  action: serverAction,
}: {
  person?: Person;
  action: (state: ActionState, form: FormData) => Promise<ActionState>;
}) {
  const [state, action] = useActionState(serverAction, { status: 'idle' });
  const errors = errorsOf(state);
  return (
    <Card>
      <form action={action} className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre completo" name="full_name" errors={errors}>
          {(p) => <Input {...p} defaultValue={person?.full_name ?? ''} required />}
        </Field>
        <Field label="Nombre corto" name="short_name" errors={errors} hint="Como se le llama (p. ej. Alex).">
          {(p) => <Input {...p} defaultValue={person?.short_name ?? ''} />}
        </Field>
        <Field label="Correo" name="email" errors={errors} hint="Necesario para darle acceso.">
          {(p) => <Input {...p} type="email" inputMode="email" defaultValue={person?.email ?? ''} />}
        </Field>
        <Field label="Teléfono" name="phone" errors={errors}>
          {(p) => <Input {...p} type="tel" inputMode="tel" defaultValue={person?.phone ?? ''} />}
        </Field>
        <Checkbox name="is_active" label="Activa" defaultChecked={person?.is_active ?? true} />
        <Field label="Notas" name="notes" errors={errors} className="sm:col-span-2">
          {(p) => <Textarea {...p} defaultValue={person?.notes ?? ''} />}
        </Field>
        <div className="flex items-center gap-3 sm:col-span-2">
          <SubmitButton>Guardar</SubmitButton>
          <FormMessage state={state} />
        </div>
      </form>
    </Card>
  );
}
