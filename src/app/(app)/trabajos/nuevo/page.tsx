import { Suspense } from 'react';
import { ScreenSkeleton } from '@/components/ui/screen-skeleton';
import { NewJobScreen } from './new-job-screen';

export const metadata = { title: 'Nuevo trabajo' };

export default function NewJobPage() {
  return (
    <Suspense fallback={<ScreenSkeleton />}>
      <NewJobScreen />
    </Suspense>
  );
}
