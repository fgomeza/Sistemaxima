'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { PageHeader } from '@/components/ui/card';
import { QueryView } from '@/components/ui/query-view';
import { todayInCostaRica } from '@/domain/dates';
import { useView, views } from '@/hooks/queries';
import { createJob } from '@/server/actions/jobs';
import { JobForm } from '../job-form';

export function NewJobScreen() {
  const router = useRouter();
  const clientId = useSearchParams().get('cliente') ?? undefined;
  const query = useView(views.newJob());
  return (
    <>
      <PageHeader title="Nuevo trabajo" />
      <QueryView query={query} header={false}>
        {({ clients }) => (
          <JobForm
            clients={clients}
            defaults={{ client_id: clientId, scheduled_date: todayInCostaRica() }}
            action={createJob}
            onSuccess={(r) => r.id && router.push(`/trabajos/${r.id}`)}
          />
        )}
      </QueryView>
    </>
  );
}
