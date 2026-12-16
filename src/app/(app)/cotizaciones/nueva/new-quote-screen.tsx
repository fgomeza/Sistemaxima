'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { PageHeader } from '@/components/ui/card';
import { QueryView } from '@/components/ui/query-view';
import { todayInCostaRica } from '@/domain/dates';
import { useView, views } from '@/hooks/queries';
import { createQuote } from '@/server/actions/quotes';
import { QuoteForm } from '../quote-form';

// S-010: create (the number is assigned on save, DR-016), then add the lines on the quote.
export function NewQuoteScreen() {
  const router = useRouter();
  const clientId = useSearchParams().get('cliente') ?? undefined;
  const query = useView(views.newQuote());
  return (
    <>
      <PageHeader title="Nueva cotización" description="El número se asigna al guardar. Las líneas se agregan después." />
      <QueryView query={query} header={false}>
        {({ clients }) => (
          <QuoteForm
            clients={clients}
            defaults={{ client_id: clientId, quote_date: todayInCostaRica() }}
            action={createQuote}
            onSuccess={(r) => r.id && router.push(`/cotizaciones/${r.id}`)}
          />
        )}
      </QueryView>
    </>
  );
}
