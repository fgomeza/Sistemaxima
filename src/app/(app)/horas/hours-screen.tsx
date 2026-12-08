'use client';
import { useSearchParams } from 'next/navigation';
import { Card, CardTitle, EmptyState, PageHeader } from '@/components/ui/card';
import { QueryView } from '@/components/ui/query-view';
import { isValidDate, todayInCostaRica } from '@/domain/dates';
import { useView, views } from '@/hooks/queries';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import { EntryList } from './entry-list';
import { HoursForm } from './hours-form';

// S-014 / S-013: founders record hours from the signed sheet (Q2.1), with start and end (Q2.2).
export function HoursScreen() {
  const sp = useSearchParams();
  const fecha = sp.get('fecha');
  // Rendered only in the browser (inside the useSearchParams boundary), so "today" is the real one.
  const requested = fecha && isValidDate(fecha) ? fecha : todayInCostaRica();
  const query = useView(views.hours(requested));
  return (
    <>
      <PageHeader title="Registrar horas" description="Desde la hoja firmada: entrada y salida de cada persona. La hoja en papel sigue siendo el respaldo." />
      <QueryView query={query} header={false}>
        {({ date, jobs, crews, people, entries, policy, holidays }) => {
          const trabajo = sp.get('trabajo');
          const selectedJob = jobs.find((j) => j.id === trabajo)?.id ?? jobs.find((j) => j.scheduledDate === date)?.id ?? null;
          return (
            <div className={cn('space-y-6', query.isPlaceholderData && 'opacity-60')}>
              <HoursForm
                key={`${date}-${selectedJob ?? 'none'}`}
                date={date}
                jobs={jobs}
                initialJobId={selectedJob}
                crews={crews}
                people={people}
                policy={policy}
                holidays={holidays}
              />
              <Card>
                <CardTitle>Turnos del {formatDate(date)}</CardTitle>
                {entries.length === 0 ? <EmptyState>Sin turnos registrados en esta fecha.</EmptyState> : <EntryList entries={entries} policy={policy} holidays={holidays} />}
              </Card>
            </div>
          );
        }}
      </QueryView>
    </>
  );
}
