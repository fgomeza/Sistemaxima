import { QuoteScreen } from './quote-screen';

export const metadata = { title: 'Cotización' };

// Static shell: rendered once on the first visit and reused for every id (data loads on the client).
export function generateStaticParams() {
  return [];
}

export default function QuotePage() {
  return <QuoteScreen />;
}
