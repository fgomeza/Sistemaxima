'use client';
import { Briefcase, Clock, Wallet } from 'lucide-react';
import Link from 'next/link';
import { LinkButton } from '@/components/ui/button';
import { Badge, Card, CardTitle, EmptyState, PageHeader } from '@/components/ui/card';
import { QueryView } from '@/components/ui/query-view';
import { useView, views } from '@/hooks/queries';
import { formatDate, formatTimeOfDay, formatTimeRange } from '@/lib/format';
import { useTimeFormat } from '@/hooks/use-time-format';

export function HomeScreen() {
  const timeFormat = useTimeFormat();
  const query = useView(views.home());
  // From the server: this part is prerendered, so computing it here would show the build date.
  const today = query.data?.today;
  return (
    <>
      <PageHeader title={`Hola${query.data?.personName ? `, ${query.data.personName}` : ''}`} description={today ? formatDate(today) : ' '} />
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <LinkButton href="/horas" size="lg" className="h-16">
          <Clock aria-hidden /> Registrar horas
        </LinkButton>
        <LinkButton href="/trabajos/nuevo" variant="secondary" size="lg" className="h-16">
          <Briefcase aria-hidden /> Nuevo trabajo
        </LinkButton>
        <LinkButton href="/planilla" variant="secondary" size="lg" className="h-16">
          <Wallet aria-hidden /> Reporte de planilla
        </LinkButton>
      </div>

      <QueryView query={query} header={false}>
        {({ upcoming, todayEntries }) => (
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardTitle>Trabajos de los próximos 7 días</CardTitle>
              {upcoming.length === 0 ? (
                <EmptyState>No hay trabajos programados.</EmptyState>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {upcoming.map((j) => (
                    <li key={j.id}>
                      <Link href={`/trabajos/${j.id}`} className="flex items-center justify-between gap-2 py-3 hover:bg-slate-50">
                        <span>
                          <span className="font-medium">{j.title}</span>
                          <span className="block text-sm text-slate-600">{j.client?.name}</span>
                        </span>
                        <span className="text-right text-sm text-slate-600">
                          {formatDate(j.scheduled_date)}
                          <span className="block">{formatTimeOfDay(j.start_time, timeFormat)}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card>
              <CardTitle>Horas registradas hoy</CardTitle>
              {todayEntries.length === 0 ? (
                <EmptyState>Todavía no hay horas registradas hoy.</EmptyState>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {todayEntries.map((e) => (
                    <li key={e.id} className="flex items-center justify-between py-2">
                      <span>{e.person?.short_name || e.person?.full_name}</span>
                      <Badge>{e.start_time ? formatTimeRange(e.start_time, e.end_time, timeFormat) : `${e.hours} h`}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        )}
      </QueryView>
    </>
  );
}
