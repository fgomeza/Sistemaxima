'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { LinkButton } from '@/components/ui/button';
import { Badge, EmptyState, PageHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/form';
import { QueryView } from '@/components/ui/query-view';
import type { Currency } from '@/domain/money';
import { useView, views } from '@/hooks/queries';
import { formatDate, formatMoney } from '@/lib/format';
import { QUOTE_STATUS_TONE } from '@/lib/quote-status';

// S-010: find any quote quickly (R19).
export function QuotesScreen() {
  const router = useRouter();
  const q = (useSearchParams().get('q') ?? '').slice(0, 100);
  const query = useView(views.quotes(q));
  return (
    <>
      <PageHeader title="Cotizaciones" actions={<LinkButton href="/cotizaciones/nueva">Nueva cotización</LinkButton>} />
      <form
        className="mb-4"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          const value = String(new FormData(e.currentTarget).get('q') ?? '').trim();
          router.replace(value ? `/cotizaciones?q=${encodeURIComponent(value)}` : '/cotizaciones');
        }}
      >
        <label htmlFor="q" className="sr-only">Buscar cotización</label>
        <Input id="q" name="q" type="search" placeholder="Buscar por número (CT-26-12)…" defaultValue={q} />
      </form>
      <QueryView query={query} header={false}>
        {({ quotes }) =>
          quotes.length === 0 ? (
            <EmptyState>{q ? 'Ninguna cotización coincide.' : 'Todavía no hay cotizaciones.'}</EmptyState>
          ) : (
            <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
              {quotes.map((c) => (
                <li key={c.id}>
                  <Link href={`/cotizaciones/${c.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50">
                    <span>
                      <span className="font-medium">{c.quote_number}</span>{' '}
                      <span className="text-slate-700">{c.client?.name}</span>
                      {c.end_client && <span className="text-slate-700"> → {c.end_client.name}</span>}
                      <span className="block text-sm text-slate-600">{formatDate(c.quote_date)}</span>
                    </span>
                    <span className="flex flex-col items-end gap-1">
                      <span className="font-medium tabular-nums">{formatMoney(c.totals.total, c.currency as Currency)}</span>
                      <Badge tone={QUOTE_STATUS_TONE[c.status] ?? 'slate'}>{c.status}</Badge>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )
        }
      </QueryView>
    </>
  );
}
