'use client';
import { Card } from '@/components/ui/card';
import { Checkbox, Field, Input, Select, Textarea } from '@/components/ui/form';
import { errorsOf, FormMessage, SubmitButton } from '@/components/ui/form-status';
import { useFormAction } from '@/hooks/use-form-action';
import type { Database } from '@/server/database.types';
import type { ActionState } from '@/server/forms';

type Client = Database['public']['Tables']['clients']['Row'];

export function ClientForm({
  client,
  action: serverAction,
  onSuccess,
}: {
  client?: Client;
  action: (state: ActionState, form: FormData) => Promise<ActionState>;
  onSuccess?: (result: Extract<ActionState, { status: 'ok' }>) => void;
}) {
  const [state, action] = useFormAction(serverAction, onSuccess);
  const errors = errorsOf(state);
  return (
    <Card>
      <form action={action} className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre" name="name" errors={errors}>
          {(p) => <Input {...p} defaultValue={client?.name ?? ''} required />}
        </Field>
        <Field label="Tipo" name="kind" errors={errors} hint="Intermediario: tiene el contrato con el cliente final y nos subcontrata.">
          {(p) => (
            <Select {...p} defaultValue={client?.kind ?? 'Cliente'}>
              <option value="Cliente">Cliente</option>
              <option value="Intermediario">Intermediario</option>
            </Select>
          )}
        </Field>
        <Field label="Cédula" name="legal_id" errors={errors}>
          {(p) => <Input {...p} defaultValue={client?.legal_id ?? ''} />}
        </Field>
        <Field label="Contacto" name="contact_name" errors={errors}>
          {(p) => <Input {...p} defaultValue={client?.contact_name ?? ''} />}
        </Field>
        <Field label="Correo" name="email" errors={errors}>
          {(p) => <Input {...p} type="email" inputMode="email" defaultValue={client?.email ?? ''} />}
        </Field>
        <Field label="Teléfono" name="phone" errors={errors}>
          {(p) => <Input {...p} type="tel" inputMode="tel" defaultValue={client?.phone ?? ''} />}
        </Field>
        <Checkbox name="is_active" label="Activo" defaultChecked={client?.is_active ?? true} />
        <Field label="Notas" name="notes" errors={errors} className="sm:col-span-2">
          {(p) => <Textarea {...p} defaultValue={client?.notes ?? ''} />}
        </Field>
        <div className="flex items-center gap-3 sm:col-span-2">
          <SubmitButton>Guardar</SubmitButton>
          <FormMessage state={state} />
        </div>
      </form>
    </Card>
  );
}
