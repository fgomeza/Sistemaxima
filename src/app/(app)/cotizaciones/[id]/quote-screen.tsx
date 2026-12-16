'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Badge, Card, CardTitle, EmptyState, PageHeader } from '@/components/ui/card';
import { FormMessage } from '@/components/ui/form-status';
import { QueryView } from '@/components/ui/query-view';
import { STATUS_TONE } from '@/components/jobs/job-list';
import type { Currency } from '@/domain/money';
import { useView, views } from '@/hooks/queries';
import { useAction } from '@/hooks/use-form-action';
import { formatDate, formatMoney } from '@/lib/format';
import { canCreateJobFromQuote, isQuoteEditable, QUOTE_STATUS_TONE } from '@/lib/quote-status';
import { setQuoteStatus, updateQuote } from '@/server/actions/quotes';
import { QuoteForm } from '../quote-form';
import { AcceptQuote } from './accept-quote';
import { QuoteItems } from './quote-items';

// S-010: quote detail: data, lines with DR-015 totals, status, and its jobs (R28).
export function QuoteScreen() {
  const { id } = useParams<{ id: string }>();
  const query = useView(views.quote(id));
  const status = useAction();
  return (
    <QueryView query={query}>
      {({ quote, clients, jobs }) => {
        const editable = isQuoteEditable(quote.status);
        const currency = quote.currency as Currency;
        const setStatus = (s: string) => status.run(() => setQuoteStatus(id, s));
        return (
          <>
            <PageHeader
              title={quote.quote_number}
              description={`${quote.client?.name ?? ''}${quote.end_client ? ` → ${quote.end_client.name}` : ''} · ${formatDate(quote.quote_date)}`}
              actions={
                <>
                  <Badge tone={QUOTE_STATUS_TONE[quote.status] ?? 'slate'} className="self-center">{quote.status}</Badge>
                  {quote.status === 'borrador' && (
                    <Button variant="secondary" disabled={status.pending} onClick={() => setStatus('enviada')}>Marcar como enviada</Button>
                  )}
                  {editable && (
                    <Button variant="secondary" disabled={status.pending} onClick={() => setStatus('rechazada')}>Rechazada</Button>
                  )}
                  {(quote.status === 'enviada' || quote.status === 'rechazada') && (
                    <Button variant="ghost" disabled={status.pending} onClick={() => setStatus('borrador')}>Volver a borrador</Button>
                  )}
                </>
              }
            />
            <FormMessage state={status.state} />
            <div className="space-y-6">
              <QuoteItems
                key={`${quote.id}-${quote.items.map((i) => i.id).join()}`}
                quoteId={id}
                items={quote.items}
                currency={currency}
                vatRate={quote.vat_rate}
                editable={editable}
              />

              {canCreateJobFromQuote(quote.status) && (
                <AcceptQuote quoteId={id} accepted={quote.status === 'aceptada'} total={quote.totals.total} />
              )}

              <Card>
                <CardTitle>Trabajos de esta cotización</CardTitle>
                {jobs.length === 0 ? (
                  <EmptyState>Todavía no hay trabajos.</EmptyState>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {jobs.map((j) => (
                      <li key={j.id}>
                        <Link href={`/trabajos/${j.id}`} className="flex items-center justify-between gap-3 py-2 hover:bg-slate-50">
                          <span>
                            <span className="font-medium">{j.title}</span>
                            <span className="block text-sm text-slate-600">{formatDate(j.scheduled_date)}</span>
                          </span>
                          <span className="flex items-center gap-2">
                            <span className="tabular-nums">{formatMoney(j.amount, j.currency as Currency)}</span>
                            <Badge tone={STATUS_TONE[j.status] ?? 'slate'}>{j.status}</Badge>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              <section aria-label="Datos de la cotización">
                <QuoteForm quote={quote} clients={clients} disabled={!editable} action={updateQuote.bind(null, id)} />
              </section>
            </div>
          </>
        );
      }}
    </QueryView>
  );
}
