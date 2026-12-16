import { Suspense } from 'react';
import { ScreenSkeleton } from '@/components/ui/screen-skeleton';
import { QuotesScreen } from './quotes-screen';

export const metadata = { title: 'Cotizaciones' };

export default function QuotesPage() {
  return (
    <Suspense fallback={<ScreenSkeleton />}>
      <QuotesScreen />
    </Suspense>
  );
}
