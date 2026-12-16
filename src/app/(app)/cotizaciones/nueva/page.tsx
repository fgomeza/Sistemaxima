import { Suspense } from 'react';
import { ScreenSkeleton } from '@/components/ui/screen-skeleton';
import { NewQuoteScreen } from './new-quote-screen';

export const metadata = { title: 'Nueva cotización' };

export default function NewQuotePage() {
  return (
    <Suspense fallback={<ScreenSkeleton />}>
      <NewQuoteScreen />
    </Suspense>
  );
}
