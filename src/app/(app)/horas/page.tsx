import { Suspense } from 'react';
import { ScreenSkeleton } from '@/components/ui/screen-skeleton';
import { HoursScreen } from './hours-screen';

export const metadata = { title: 'Registrar horas' };

export default function HoursPage() {
  return (
    <Suspense fallback={<ScreenSkeleton />}>
      <HoursScreen />
    </Suspense>
  );
}
