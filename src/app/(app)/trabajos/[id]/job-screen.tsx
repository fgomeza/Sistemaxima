'use client';
import { useParams } from 'next/navigation';
import { LinkButton } from '@/components/ui/button';
import { Alert, Badge, Card, CardTitle, EmptyState, PageHeader } from '@/components/ui/card';
import { QueryView } from '@/components/ui/query-view';
import { STATUS_TONE } from '@/components/jobs/job-list';
import type { Currency } from '@/domain/money';
import { useView, views } from '@/hooks/queries';
import { formatDate, formatHours, formatMinutesAsHours, formatMoney, formatTimeRange } from '@/lib/format';
import { updateJob } from '@/server/actions/jobs';
import { JobForm } from '../job-form';
import { CrewPanel } from './crew-panel';
import { useTimeFormat } from '@/hooks/use-time-format';

// S-014: job detail, crew, hours and labor cost (Q2.12).
export function JobScreen() {
  const timeFormat = useTimeFormat();
  const { id } = useParams<{ id: string }>();
  const query = useView(views.job(id));
  return (
    <QueryView query={query}>
      {({ job, clients, crew, people, entries, labor }) => {
        const pricedById = new Map(labor.priced.map((p) => [p.entry.id, p]));
        return (
          <>
            <PageHeader
              title={job.title}
              description={`${job.client?.name ?? ''}${job.end_client ? ` → ${job.end_client.name}` : ''} · ${formatDate(job.scheduled_date)}`}
              actions={
                <>
                  {job.quote && (
                    <LinkButton variant="ghost" href={`/cotizaciones/${job.quote.id}`}>
                      Cotización {job.quote.quote_number}
                    </LinkButton>
                  )}
                  <Badge tone={STATUS_TONE[job.status] ?? 'slate'} className="self-center">{job.status}</Badge>
                  <LinkButton href={`/horas?fecha=${job.scheduled_date}&trabajo=${job.id}`}>Registrar horas</LinkButton>
                </>
              }
            />
            <div className="space-y-6">
              <CrewPanel jobId={id} crew={crew} people={people} />

              <Card>
                <CardTitle>Horas registradas</CardTitle>
                {entries.length === 0 ? (
                  <EmptyState>Todavía no hay horas en este trabajo.</EmptyState>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead className="text-left text-slate-600">
                        <tr>
                          <th className="py-2 pr-3">Persona</th>
                          <th className="py-2 pr-3">Fecha</th>
                          <th className="py-2 pr-3">Horario</th>
                          <th className="py-2 pr-3">Jornada</th>
                          <th className="py-2 pr-3 text-right">Horas</th>
                          <th className="py-2 pr-3 text-right">Extras</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {entries.map((e) => {
                          const p = pricedById.get(e.id);
                          return (
                            <tr key={e.id}>
                              <td className="py-2 pr-3">{e.person?.short_name || e.person?.full_name}</td>
                              <td className="py-2 pr-3">{formatDate(e.work_date)}</td>
                              <td className="py-2 pr-3">{e.start_time ? formatTimeRange(e.start_time, e.end_time, timeFormat) : `${e.hours} h (sin horario)`}</td>
                              <td className="py-2 pr-3">{p ? p.pay.shift.jornada : '—'}</td>
                              <td className="py-2 pr-3 text-right">{p ? formatMinutesAsHours(p.pay.shift.workedMinutes) : '—'}</td>
                              <td className="py-2 pr-3 text-right">{p ? formatMinutesAsHours(p.pay.shift.overtimeMinutes) : '—'}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>

              <Card>
                <CardTitle>Costo de mano de obra</CardTitle>
                <p className="mb-3 text-sm text-slate-600">
                  Separado en ordinaria, extra y días dobles, para poder cobrarle al cliente las extras y el trabajo nocturno. Incluye las cargas sociales con las tasas vigentes.
                </p>
                {labor.unpriced.length > 0 && (
                  <div className="mb-3">
                    <Alert>Hay {labor.unpriced.length} turno(s) de personas sin contratación vigente: no se incluyen en el costo.</Alert>
                  </div>
                )}
                {labor.cost.length === 0 ? (
                  <EmptyState>Sin costo calculado.</EmptyState>
                ) : (
                  labor.cost.map((c) => (
                    <dl key={c.currency} className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
                      <Stat label={`Ordinaria (${formatHours(c.ordinaryHours)} h)`} value={formatMoney(c.ordinaryPay, c.currency)} />
                      <Stat label={`Extras (${formatHours(c.overtimeHours)} h)`} value={formatMoney(c.overtimePay, c.currency)} />
                      <Stat label={`Feriado / descanso (${formatHours(c.doubleDayHours)} h)`} value={formatMoney(c.doubleDayPay, c.currency)} />
                      <Stat label="Horas nocturnas" value={`${formatHours(c.nightHours)} h`} />
                      <Stat label="Salario bruto" value={formatMoney(c.grossPay, c.currency)} />
                      <Stat label="Cargas sociales" value={formatMoney(c.contributions.patronal + c.contributions.obrera + c.contributions.ins, c.currency)} />
                      <Stat label="Costo total" value={formatMoney(c.totalCost, c.currency)} strong />
                      {job.amount !== null && job.currency === c.currency && (
                        <Stat label="Cobrado (sin IVA)" value={formatMoney(Number(job.amount), job.currency as Currency)} />
                      )}
                    </dl>
                  ))
                )}
              </Card>

              <JobForm job={job} clients={clients} action={updateJob.bind(null, id)} />
            </div>
          </>
        );
      }}
    </QueryView>
  );
}

function Stat({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className={strong ? 'text-lg font-bold' : 'font-medium'}>{value}</dd>
    </div>
  );
}
