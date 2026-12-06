import { PageHeader } from '@/components/ui/card';
import { todayInCostaRica } from '@/domain/dates';
import { createJob } from '@/server/actions/jobs';
import { listClients } from '@/server/queries/core';
import { JobForm } from '../job-form';

export const metadata = { title: 'Nuevo trabajo' };

export default async function NewJobPage({ searchParams }: { searchParams: Promise<{ cliente?: string }> }) {
  const { cliente } = await searchParams;
  const clients = await listClients({ activeOnly: true });
  return (
    <>
      <PageHeader title="Nuevo trabajo" />
      <JobForm clients={clients} defaults={{ client_id: cliente, scheduled_date: todayInCostaRica() }} action={createJob} />
    </>
  );
}
