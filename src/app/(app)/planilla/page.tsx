import { Suspense } from 'react';
import { ScreenSkeleton } from '@/components/ui/screen-skeleton';
import { PayrollScreen } from './planilla-screen';

export const metadata = { title: 'Planilla' };

export default function PayrollPage() {
  return (
    <Suspense fallback={<ScreenSkeleton />}>
      <PayrollScreen />
    </Suspense>
  );
}
