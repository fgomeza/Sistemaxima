import { PageHeader } from '@/components/ui/card';
import { createClientRecord } from '@/server/actions/clients';
import { ClientForm } from '../client-form';

export const metadata = { title: 'Nuevo cliente' };

export default function NewClientPage() {
  return (
    <>
      <PageHeader title="Nuevo cliente" />
      <ClientForm action={createClientRecord} />
    </>
  );
}
