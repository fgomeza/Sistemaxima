import { Suspense } from 'react';
import { ScreenSkeleton } from '@/components/ui/screen-skeleton';
import { ClientsScreen } from './clients-screen';

export const metadata = { title: 'Clientes' };

export default function ClientsPage() {
  return (
    <Suspense fallback={<ScreenSkeleton />}>
      <ClientsScreen />
    </Suspense>
  );
}
