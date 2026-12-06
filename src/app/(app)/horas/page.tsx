import { Card, CardTitle, EmptyState, PageHeader } from '@/components/ui/card';
import { addDays, isValidDate, todayInCostaRica } from '@/domain/dates';
import { formatDate } from '@/lib/format';
import { listCrewsForJobs, listJobs, listPeople, listTimeEntries } from '@/server/queries/core';
import { getHolidays, getPolicy } from '@/server/queries/payroll';
import { EntryList } from './entry-list';
import { HoursForm } from './hours-form';

export const metadata = { title: 'Registrar horas' };

// S-014 / S-013: founders record hours from the signed sheet (Q2.1), with start and end (Q2.2).
export default async function HoursPage({ searchParams }: { searchParams: Promise<{ fecha?: string; trabajo?: string }> }) {
  const sp = await searchParams;
  const date = sp.fecha && isValidDate(sp.fecha) ? sp.fecha : todayInCostaRica();
  // Jobs of the week before the date too: a job can last several days.
  const jobs = (await listJobs({ from: addDays(date, -7), to: addDays(date, 1) })).filter((j) => j.status !== 'cancelado');
  const [people, entries, { policy }, holidays, crews] = await Promise.all([
    listPeople({ activeOnly: true }),
    listTimeEntries({ workDate: date }),
    getPolicy(date),
    getHolidays(date, addDays(date, 1)),
    listCrewsForJobs(jobs.map((j) => j.id)),
  ]);
  const selectedJob = jobs.find((j) => j.id === sp.trabajo)?.id ?? jobs.find((j) => j.scheduled_date === date)?.id ?? null;

  return (
    <>
      <PageHeader title="Registrar horas" description="Desde la hoja firmada: entrada y salida de cada persona. La hoja en papel sigue siendo el respaldo." />
      <div className="space-y-6">
        <HoursForm
          key={`${date}-${selectedJob ?? 'none'}`}
          date={date}
          jobs={jobs.map((j) => ({ id: j.id, title: j.title, clientName: j.client?.name ?? '', startTime: j.start_time?.slice(0, 5) ?? null, scheduledDate: j.scheduled_date }))}
          initialJobId={selectedJob}
          crews={crews}
          people={people.map((p) => ({ id: p.id, name: p.full_name }))}
          policy={policy}
          holidays={holidays}
        />
        <Card>
          <CardTitle>Turnos del {formatDate(date)}</CardTitle>
          {entries.length === 0 ? <EmptyState>Sin turnos registrados en esta fecha.</EmptyState> : <EntryList entries={entries} policy={policy} holidays={holidays} />}
        </Card>
      </div>
    </>
  );
}
