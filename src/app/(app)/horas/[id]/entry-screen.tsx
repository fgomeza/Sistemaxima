'use client';
import { useParams } from 'next/navigation';
import { PageHeader } from '@/components/ui/card';
import { QueryView } from '@/components/ui/query-view';
import { useView, views } from '@/hooks/queries';
import { EditEntryForm } from './edit-entry-form';

export function EntryScreen() {
  const { id } = useParams<{ id: string }>();
  const query = useView(views.entry(id));
  return (
    <QueryView query={query}>
      {({ entry, personName, jobs }) => (
        <>
          <PageHeader title="Editar turno" description={personName ?? undefined} />
          <EditEntryForm entry={entry} jobs={jobs} />
        </>
      )}
    </QueryView>
  );
}
