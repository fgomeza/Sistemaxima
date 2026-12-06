import { PageHeader } from '@/components/ui/card';
import { createPerson } from '@/server/actions/people';
import { PersonForm } from '../person-form';

export const metadata = { title: 'Nueva persona' };

export default function NewPersonPage() {
  return (
    <>
      <PageHeader title="Nueva persona" />
      <PersonForm action={createPerson} />
    </>
  );
}
