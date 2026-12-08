'use client';
import { useRouter } from 'next/navigation';
import { PageHeader } from '@/components/ui/card';
import { createPerson } from '@/server/actions/people';
import { PersonForm } from '../person-form';

export function NewPersonScreen() {
  const router = useRouter();
  return (
    <>
      <PageHeader title="Nueva persona" />
      <PersonForm action={createPerson} onSuccess={(r) => r.id && router.push(`/personas/${r.id}`)} />
    </>
  );
}
