'use client';
import { Card } from '@/components/ui/card';
import { Field, Input, Select, Textarea } from '@/components/ui/form';
import { errorsOf, FormMessage, SubmitButton } from '@/components/ui/form-status';
import { useFormAction } from '@/hooks/use-form-action';
import type { Database } from '@/server/database.types';
import type { ActionState } from '@/server/forms';

type Quote = Database['public']['Tables']['quotes']['Row'];
type ClientOption = { id: string; name: string; kind: string };

// S-010: the quote's header data. The number is assigned by the database (DR-016).
export function QuoteForm({
  quote,
  clients,
  defaults,
  disabled = false,
  action: serverAction,
  onSuccess,
}: {
  quote?: Quote;
  clients: ClientOption[];
  defaults?: { client_id?: string; quote_date?: string };
  disabled?: boolean;
  action: (state: ActionState, form: FormData) => Promise<ActionState>;
  onSuccess?: (result: Extract<ActionState, { status: 'ok' }>) => void;
}) {
  const [state, action] = useFormAction(serverAction, onSuccess);
  const errors = errorsOf(state);
  return (
    <Card>
      <form action={action}>
        <fieldset disabled={disabled} className="grid gap-4 sm:grid-cols-2">
          <Field label="Cliente" name="client_id" errors={errors}>
            {(p) => (
              <Select {...p} defaultValue={quote?.client_id ?? defaults?.client_id ?? ''} required>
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
              <Select {...p} defaultValue={quote?.end_client_id ?? ''}>
                <option value="">— Ninguno —</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Descripción del servicio" name="description" errors={errors} hint="Será el título del trabajo al aceptarla." className="sm:col-span-2">
            {(p) => <Input {...p} defaultValue={quote?.description ?? ''} />}
          </Field>
          <Field label="Dirigida a" name="contact_name" errors={errors}>
            {(p) => <Input {...p} defaultValue={quote?.contact_name ?? ''} />}
          </Field>
          <Field label="Fecha" name="quote_date" errors={errors}>
            {(p) => <Input {...p} type="date" defaultValue={quote?.quote_date ?? defaults?.quote_date ?? ''} required />}
          </Field>
          <Field label="Válida hasta" name="valid_until" errors={errors}>
            {(p) => <Input {...p} type="date" defaultValue={quote?.valid_until ?? ''} />}
          </Field>
          <Field label="Seguimiento" name="follow_up_date" errors={errors} hint="Cuándo enviarla o volver a contactar al cliente.">
            {(p) => <Input {...p} type="date" defaultValue={quote?.follow_up_date ?? ''} />}
          </Field>
          <Field label="Moneda" name="currency" errors={errors}>
            {(p) => (
              <Select {...p} defaultValue={quote?.currency ?? 'CRC'}>
                <option value="CRC">Colones (CRC)</option>
                <option value="USD">Dólares (USD)</option>
              </Select>
            )}
          </Field>
          <Field label="IVA (%)" name="vat_rate" errors={errors}>
            {(p) => <Input {...p} type="number" inputMode="decimal" min="0" max="100" step="0.01" defaultValue={quote?.vat_rate ?? 13} required />}
          </Field>
          <Field label="Condiciones" name="terms" errors={errors} className="sm:col-span-2">
            {(p) => <Textarea {...p} defaultValue={quote?.terms ?? ''} />}
          </Field>
          {!disabled && (
            <div className="flex items-center gap-3 sm:col-span-2">
              <SubmitButton>Guardar</SubmitButton>
              <FormMessage state={state} />
            </div>
          )}
        </fieldset>
      </form>
    </Card>
  );
}
