'use client';
import { useRouter } from 'next/navigation';
import { PageHeader } from '@/components/ui/card';
import { createClientRecord } from '@/server/actions/clients';
import { ClientForm } from '../client-form';

export function NewClientScreen() {
  const router = useRouter();
  return (
    <>
      <PageHeader title="Nuevo cliente" />
      <ClientForm action={createClientRecord} onSuccess={(r) => r.id && router.push(`/clientes/${r.id}`)} />
    </>
  );
}
