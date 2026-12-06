import { notFound } from 'next/navigation';
import { Card, CardTitle, EmptyState, PageHeader } from '@/components/ui/card';
import { LinkButton } from '@/components/ui/button';
import { JobList } from '@/components/jobs/job-list';
import { updateClientRecord } from '@/server/actions/clients';
import { getClient, listJobs } from '@/server/queries/core';
import { ClientForm } from '../client-form';

export default async function ClientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const client = await getClient(id);
  if (!client) notFound();
  const jobs = await listJobs({ clientId: id });
  return (
    <>
      <PageHeader title={client.name} actions={<LinkButton href={`/trabajos/nuevo?cliente=${id}`}>Nuevo trabajo</LinkButton>} />
      <div className="space-y-6">
        <ClientForm client={client} action={updateClientRecord.bind(null, id)} />
        <Card>
          <CardTitle>Trabajos</CardTitle>
          {jobs.length === 0 ? <EmptyState>Sin trabajos.</EmptyState> : <JobList jobs={jobs} />}
        </Card>
      </div>
    </>
  );
}
