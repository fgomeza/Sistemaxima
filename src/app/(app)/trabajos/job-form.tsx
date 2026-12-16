'use client';
import { Card } from '@/components/ui/card';
import { Field, Input, Select, Textarea } from '@/components/ui/form';
import { TimeField } from '@/components/ui/time-field';
import { errorsOf, FormMessage, SubmitButton } from '@/components/ui/form-status';
import { useFormAction } from '@/hooks/use-form-action';
import type { Database } from '@/server/database.types';
import type { ActionState } from '@/server/forms';

type Job = Database['public']['Tables']['jobs']['Row'];
type ClientOption = { id: string; name: string; kind: string };

export function JobForm({
  job,
  clients,
  defaults,
  action: serverAction,
  onSuccess,
}: {
  job?: Job;
  clients: ClientOption[];
  defaults?: { client_id?: string; scheduled_date?: string };
  action: (state: ActionState, form: FormData) => Promise<ActionState>;
  onSuccess?: (result: Extract<ActionState, { status: 'ok' }>) => void;
}) {
  const [state, action] = useFormAction(serverAction, onSuccess);
  const errors = errorsOf(state);
  return (
    <Card>
      <form action={action} className="grid gap-4 sm:grid-cols-2">
        <Field label="Título" name="title" errors={errors} hint="P. ej. Limpieza de campanas, Tanque 2.">
          {(p) => <Input {...p} defaultValue={job?.title ?? ''} required />}
        </Field>
        <Field label="Cliente" name="client_id" errors={errors}>
          {(p) => (
            <Select {...p} defaultValue={job?.client_id ?? defaults?.client_id ?? ''} required>
              <option value="" disabled>
                Elegir…
              </option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {c.kind === 'Intermediario' ? ' (intermediario)' : ''}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Cliente final (si hay intermediario)" name="end_client_id" errors={errors}>
          {(p) => (
            <Select {...p} defaultValue={job?.end_client_id ?? ''}>
              <option value="">— Ninguno —</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Estado" name="status" errors={errors}>
          {(p) => (
            <Select {...p} defaultValue={job?.status ?? 'programado'}>
              <option value="programado">Programado</option>
              <option value="realizado">Realizado</option>
              <option value="cancelado">Cancelado</option>
            </Select>
          )}
        </Field>
        <Field label="Fecha" name="scheduled_date" errors={errors}>
          {(p) => <Input {...p} type="date" defaultValue={job?.scheduled_date ?? defaults?.scheduled_date ?? ''} required />}
        </Field>
        <Field label="Hora de inicio" name="start_time" errors={errors} hint="Se propone como hora de entrada de la cuadrilla.">
          {(p) => <TimeField {...p} label="Hora de inicio" defaultValue={job?.start_time} />}
        </Field>
        <Field label="Monto cobrado (sin IVA)" name="amount" errors={errors}>
          {(p) => <Input {...p} type="number" inputMode="decimal" min="0" step="0.01" defaultValue={job?.amount ?? ''} />}
        </Field>
        <Field label="Moneda" name="currency" errors={errors}>
          {(p) => (
            <Select {...p} defaultValue={job?.currency ?? 'CRC'}>
              <option value="CRC">Colones (CRC)</option>
              <option value="USD">Dólares (USD)</option>
            </Select>
          )}
        </Field>
        <Field label="Descripción" name="description" errors={errors} className="sm:col-span-2">
          {(p) => <Textarea {...p} defaultValue={job?.description ?? ''} />}
        </Field>
        <Field label="Notas" name="notes" errors={errors} className="sm:col-span-2">
          {(p) => <Textarea {...p} defaultValue={job?.notes ?? ''} />}
        </Field>
        <div className="flex items-center gap-3 sm:col-span-2">
          <SubmitButton>Guardar</SubmitButton>
          <FormMessage state={state} />
        </div>
      </form>
    </Card>
  );
}
