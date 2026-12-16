import 'server-only';
import { quoteTotals } from '@/domain/quotes';
import { listClients } from '../queries/core';
import { getQuote, listJobsOfQuote, listQuotes } from '../queries/quotes';

// S-010. Totals are derived (DR-015), never stored.

type QuoteRow = NonNullable<Awaited<ReturnType<typeof getQuote>>>;

function withTotals<Q extends Pick<QuoteRow, 'items' | 'vat_rate'>>(quote: Q) {
  return { ...quote, totals: quoteTotals(quote.items, quote.vat_rate) };
}

export async function listQuotesWithTotals(opts: { search?: string; clientId?: string }) {
  return (await listQuotes(opts)).map(withTotals);
}

export async function getQuotesView(search?: string) {
  return { quotes: await listQuotesWithTotals({ search: search?.slice(0, 100) }) };
}

export async function getNewQuoteView() {
  return { clients: await listClients({ activeOnly: true }) };
}

export async function getQuoteView(id: string) {
  const quote = await getQuote(id);
  if (!quote) return null;
  const [clients, jobs] = await Promise.all([listClients(), listJobsOfQuote(id)]);
  return { quote: withTotals(quote), clients, jobs };
}

export type QuotesView = Awaited<ReturnType<typeof getQuotesView>>;
export type NewQuoteView = Awaited<ReturnType<typeof getNewQuoteView>>;
export type QuoteView = NonNullable<Awaited<ReturnType<typeof getQuoteView>>>;
