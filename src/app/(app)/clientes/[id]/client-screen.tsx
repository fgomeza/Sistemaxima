'use client';
import { useParams } from 'next/navigation';
import { JobList } from '@/components/jobs/job-list';
import { LinkButton } from '@/components/ui/button';
import { Card, CardTitle, EmptyState, PageHeader } from '@/components/ui/card';
import { QueryView } from '@/components/ui/query-view';
import { useView, views } from '@/hooks/queries';
import { updateClientRecord } from '@/server/actions/clients';
import { ClientForm } from '../client-form';

export function ClientScreen() {
  const { id } = useParams<{ id: string }>();
  const query = useView(views.client(id));
  return (
    <QueryView query={query}>
      {({ client, jobs }) => (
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
      )}
    </QueryView>
  );
}
