import { notFound } from 'next/navigation';
import { PageHeader } from '@/components/ui/card';
import { addDays } from '@/domain/dates';
import { getPerson, getTimeEntry, listJobs } from '@/server/queries/core';
import { EditEntryForm } from './edit-entry-form';

export const metadata = { title: 'Editar turno' };

export default async function EditEntryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const entry = await getTimeEntry(id);
  if (!entry) notFound();
  const [person, jobs] = await Promise.all([
    getPerson(entry.person_id),
    listJobs({ from: addDays(entry.work_date, -14), to: addDays(entry.work_date, 7) }),
  ]);
  return (
    <>
      <PageHeader title="Editar turno" description={person?.full_name} />
      <EditEntryForm entry={entry} jobs={jobs.map((j) => ({ id: j.id, label: `${j.title} · ${j.client?.name ?? ''} (${j.scheduled_date})` }))} />
    </>
  );
}
