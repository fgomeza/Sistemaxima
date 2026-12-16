'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { JobList } from '@/components/jobs/job-list';
import { LinkButton } from '@/components/ui/button';
import { Badge, Card, CardTitle, EmptyState, PageHeader } from '@/components/ui/card';
import { QueryView } from '@/components/ui/query-view';
import type { Currency } from '@/domain/money';
import { useView, views } from '@/hooks/queries';
import { formatDate, formatMoney } from '@/lib/format';
import { QUOTE_STATUS_TONE } from '@/lib/quote-status';
import { updateClientRecord } from '@/server/actions/clients';
import { ClientForm } from '../client-form';

export function ClientScreen() {
  const { id } = useParams<{ id: string }>();
  const query = useView(views.client(id));
  return (
    <QueryView query={query}>
      {({ client, jobs, quotes }) => (
        <>
          <PageHeader title={client.name} actions={
              <>
                <LinkButton variant="secondary" href={`/cotizaciones/nueva?cliente=${id}`}>Nueva cotización</LinkButton>
                <LinkButton href={`/trabajos/nuevo?cliente=${id}`}>Nuevo trabajo</LinkButton>
              </>
            }
          />
          <div className="space-y-6">
            <ClientForm client={client} action={updateClientRecord.bind(null, id)} />
            <Card>
              <CardTitle>Cotizaciones</CardTitle>
              {quotes.length === 0 ? (
                <EmptyState>Sin cotizaciones.</EmptyState>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {quotes.map((q) => (
                    <li key={q.id}>
                      <Link href={`/cotizaciones/${q.id}`} className="flex items-center justify-between gap-3 py-2 hover:bg-slate-50">
                        <span>
                          <span className="font-medium">{q.quote_number}</span>
                          <span className="block text-sm text-slate-600">{formatDate(q.quote_date)}</span>
                        </span>
                        <span className="flex items-center gap-2">
                          <span className="tabular-nums">{formatMoney(q.totals.total, q.currency as Currency)}</span>
                          <Badge tone={QUOTE_STATUS_TONE[q.status] ?? 'slate'}>{q.status}</Badge>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card>
              <CardTitle>Trabajos</CardTitle>
              {jobs.length === 0 ? <EmptyState>Sin trabajos.</EmptyState> : <JobList jobs={jobs} />}
            </Card>
          </div>
        </>
      )}
    </QueryView>
  );
}
