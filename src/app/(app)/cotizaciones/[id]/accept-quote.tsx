'use client';
import { useRouter } from 'next/navigation';
import { Card, CardTitle } from '@/components/ui/card';
import { Field, Input } from '@/components/ui/form';
import { TimeField } from '@/components/ui/time-field';
import { errorsOf, FormMessage, SubmitButton } from '@/components/ui/form-status';
import { useFormAction } from '@/hooks/use-form-action';
import { acceptQuote } from '@/server/actions/quotes';

// R28: one check turns the quote into a job; the crew is assigned on the job. Q8.2: an accepted
// quote can create more visits. Q8.3: the amount starts at the quote total, IVA included.
export function AcceptQuote({ quoteId, accepted, total }: { quoteId: string; accepted: boolean; total: number }) {
  const router = useRouter();
  const [state, action] = useFormAction(acceptQuote.bind(null, quoteId), (r) => r.id && router.push(`/trabajos/${r.id}`));
  const errors = errorsOf(state);
  const title = accepted ? 'Crear otra visita' : 'Aceptar y crear trabajo';
  return (
    <Card>
      <section aria-labelledby="accept-quote-title">
        <CardTitle id="accept-quote-title">{title}</CardTitle>
        <p className="mb-3 text-sm text-slate-600">
          {accepted
            ? 'Crea otro trabajo con los datos de esta cotización.'
            : 'Marca la cotización como aceptada y crea el trabajo con sus datos. Después se asigna la cuadrilla en el trabajo.'}
        </p>
        <form action={action} className="grid gap-4 sm:grid-cols-3">
          <Field label="Fecha del trabajo" name="scheduled_date" errors={errors}>
            {(p) => <Input {...p} type="date" required />}
          </Field>
          <Field label="Hora de inicio" name="start_time" errors={errors}>
            {(p) => <TimeField {...p} label="Hora de inicio" />}
          </Field>
          <Field label="Monto del trabajo (con IVA)" name="amount" errors={errors}>
            {(p) => <Input {...p} type="number" inputMode="decimal" min="0" step="0.01" defaultValue={total} />}
          </Field>
          <div className="flex items-center gap-3 sm:col-span-3">
            <SubmitButton pendingText="Creando…">{title}</SubmitButton>
            <FormMessage state={state} />
          </div>
        </form>
      </section>
    </Card>
  );
}
