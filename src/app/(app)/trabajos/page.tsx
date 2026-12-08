import { Suspense } from 'react';
import { ScreenSkeleton } from '@/components/ui/screen-skeleton';
import { JobsScreen } from './jobs-screen';

export const metadata = { title: 'Trabajos' };

export default function JobsPage() {
  return (
    <Suspense fallback={<ScreenSkeleton />}>
      <JobsScreen />
    </Suspense>
  );
}
