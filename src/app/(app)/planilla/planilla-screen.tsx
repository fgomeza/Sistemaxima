'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Alert, Card, EmptyState, PageHeader } from '@/components/ui/card';
import { buttonVariants } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/form';
import { QueryView } from '@/components/ui/query-view';
import { addDays, firstOfMonth, lastOfMonth, todayInCostaRica } from '@/domain/dates';
import { useView, views } from '@/hooks/queries';
import { formatDate, formatHours, formatMinutesAsHours, formatMoney, formatPct, formatTimeRange } from '@/lib/format';
import { reportPeriod } from '@/lib/report-period';
import { cn } from '@/lib/utils';
import type { PayrollView } from '@/server/views/payroll';
import { useTimeFormat } from '@/hooks/use-time-format';

// Informative payroll report (Q1.4). Not used to pay until it matches the CCSS payroll.
export function PayrollScreen() {
  const sp = useSearchParams();
  // In the browser only (inside the useSearchParams boundary): the default month is the real one.
  const period = reportPeriod(Object.fromEntries(sp.entries()));
  const query = useView(views.payroll(period));
  return (
    <QueryView query={query}>
      {(data) => (
        <div className={cn(query.isPlaceholderData && 'opacity-60')}>
          <Report period={period} {...data} />
        </div>
      )}
    </QueryView>
  );
}

function Report({ period, report, people }: { period: ReturnType<typeof reportPeriod> } & PayrollView) {
  const timeFormat = useTimeFormat();
  const router = useRouter();
  const today = todayInCostaRica();
  const thisMonth = firstOfMonth(today);
  const lastMonth = firstOfMonth(addDays(thisMonth, -1));
  const q = (from: string, to: string) => `/planilla?desde=${from}&hasta=${to}${period.personId ? `&persona=${period.personId}` : ''}`;
  const exportQs = `desde=${period.from}&hasta=${period.to}${period.personId ? `&persona=${period.personId}` : ''}`;
  const shortcuts = [
    { label: 'Este mes', href: q(thisMonth, lastOfMonth(thisMonth)) },
    { label: 'Mes anterior', href: q(lastMonth, lastOfMonth(lastMonth)) },
    { label: '1.ª quincena', href: q(thisMonth, `${thisMonth.slice(0, 8)}15`) },
    { label: '2.ª quincena', href: q(`${thisMonth.slice(0, 8)}16`, lastOfMonth(thisMonth)) },
  ];

  return (
    <>
      <PageHeader
        title="Reporte de planilla"
        description="Informativo: insumo para Mayu y la contadora. No se usa para pagar hasta que calce con las planillas reales de la CCSS."
        actions={
          <>
            <Link className={buttonVariants({ variant: 'secondary' })} href="/planilla/calculadora">Calculadora</Link>
            <a className={buttonVariants({ variant: 'secondary' })} href={`/planilla/export?${exportQs}&formato=xlsx`}>Exportar Excel</a>
            <a className={buttonVariants({ variant: 'secondary' })} href={`/planilla/export?${exportQs}&formato=csv`}>CSV</a>
          </>
        }
      />

      <Card className="mb-4">
        <form
          key={`${period.from}-${period.to}-${period.personId ?? ''}`}
          className="grid gap-3 sm:grid-cols-4 sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const persona = String(f.get('persona') ?? '');
            router.push(`/planilla?desde=${String(f.get('desde') ?? '')}&hasta=${String(f.get('hasta') ?? '')}${persona ? `&persona=${persona}` : ''}`);
          }}
        >
          <Field label="Desde" name="desde">{(p) => <Input {...p} type="date" defaultValue={period.from} />}</Field>
          <Field label="Hasta" name="hasta">{(p) => <Input {...p} type="date" defaultValue={period.to} />}</Field>
          <Field label="Persona" name="persona">
            {(p) => (
              <Select {...p} defaultValue={period.personId ?? ''}>
                <option value="">Todas</option>
                {people.map((x) => (
                  <option key={x.id} value={x.id}>{x.full_name}</option>
                ))}
              </Select>
            )}
          </Field>
          <button type="submit" className={buttonVariants()}>Ver</button>
        </form>
        <div className="mt-3 flex flex-wrap gap-2">
          {shortcuts.map((s) => (
            <Link key={s.label} href={s.href} className="rounded-full border border-slate-300 px-3 py-1 text-sm hover:bg-slate-50">{s.label}</Link>
          ))}
        </div>
        <p className="mt-3 text-sm text-slate-600">
          Período: {formatDate(report.from)} a {formatDate(report.to)}. El aguinaldo acumulado cuenta desde el {formatDate(report.aguinaldoFrom)}.
        </p>
      </Card>

      {report.unpricedEntries.length > 0 && (
        <div className="mb-4">
          <Alert>{report.unpricedEntries.length} turno(s) de personas sin contratación vigente no se incluyen. Agrégales una contratación en Personas.</Alert>
        </div>
      )}

      {report.rows.length === 0 ? (
        <EmptyState>No hay horas registradas en este período.</EmptyState>
      ) : (
        <>
          <div className="mb-4 overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full min-w-[1100px] text-sm">
              <thead className="bg-slate-50 text-left text-slate-600">
                <tr>
                  <th className="sticky left-0 bg-slate-50 px-3 py-2">Persona</th>
                  <th className="px-2 py-2 text-right">Días</th>
                  <th className="px-2 py-2 text-right">H. ord.</th>
                  <th className="px-2 py-2 text-right">H. ext.</th>
                  <th className="px-2 py-2 text-right">H. noct.</th>
                  <th className="px-2 py-2 text-right">H. feriado</th>
                  <th className="px-2 py-2 text-right">Salario ord.</th>
                  <th className="px-2 py-2 text-right">Extras</th>
                  <th className="px-2 py-2 text-right">Feriados</th>
                  <th className="px-2 py-2 text-right font-bold">Bruto</th>
                  <th className="px-2 py-2 text-right">CCSS patronal</th>
                  <th className="px-2 py-2 text-right">CCSS obrera (absorbida)</th>
                  <th className="px-2 py-2 text-right">INS</th>
                  <th className="px-2 py-2 text-right">Aguinaldo período</th>
                  <th className="px-2 py-2 text-right font-bold">Aguinaldo acumulado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.rows.map((r) => (
                  <tr key={`${r.personId}-${r.currency}`}>
                    <td className="sticky left-0 bg-white px-3 py-2 font-medium">{r.personName}</td>
                    <td className="px-2 py-2 text-right">{r.days}</td>
                    <td className="px-2 py-2 text-right">{formatHours(r.ordinaryHours)}</td>
                    <td className="px-2 py-2 text-right">{formatHours(r.overtimeHours)}</td>
                    <td className="px-2 py-2 text-right">{formatHours(r.nightHours)}</td>
                    <td className="px-2 py-2 text-right">{formatHours(r.doubleDayHours)}</td>
                    <td className="px-2 py-2 text-right">{formatMoney(r.ordinaryPay, r.currency)}</td>
                    <td className="px-2 py-2 text-right">{formatMoney(r.overtimePay, r.currency)}</td>
                    <td className="px-2 py-2 text-right">{formatMoney(r.doubleDayPay, r.currency)}</td>
                    <td className="px-2 py-2 text-right font-bold">{formatMoney(r.grossPay, r.currency)}</td>
                    <td className="px-2 py-2 text-right">{formatMoney(r.contributions.patronal, r.currency)}</td>
                    <td className="px-2 py-2 text-right">{formatMoney(r.contributions.obrera, r.currency)}</td>
                    <td className="px-2 py-2 text-right">{formatMoney(r.contributions.ins, r.currency)}</td>
                    <td className="px-2 py-2 text-right">{formatMoney(r.aguinaldoPeriod, r.currency)}</td>
                    <td className="px-2 py-2 text-right font-bold">{formatMoney(r.aguinaldoAccumulated, r.currency)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-50 font-semibold">
                {report.totals.map((t) => (
                  <tr key={t.currency}>
                    <td className="sticky left-0 bg-slate-50 px-3 py-2">Total {t.currency}</td>
                    <td colSpan={5} className="px-2 py-2 text-right text-slate-600">Carga real: {formatPct(t.burdenPct)}</td>
                    <td className="px-2 py-2 text-right">{formatMoney(t.ordinaryPay, t.currency)}</td>
                    <td className="px-2 py-2 text-right">{formatMoney(t.overtimePay, t.currency)}</td>
                    <td className="px-2 py-2 text-right">{formatMoney(t.doubleDayPay, t.currency)}</td>
                    <td className="px-2 py-2 text-right">{formatMoney(t.grossPay, t.currency)}</td>
                    <td className="px-2 py-2 text-right">{formatMoney(t.contributions.patronal, t.currency)}</td>
                    <td className="px-2 py-2 text-right">{formatMoney(t.contributions.obrera, t.currency)}</td>
                    <td className="px-2 py-2 text-right">{formatMoney(t.contributions.ins, t.currency)}</td>
                    <td className="px-2 py-2 text-right">{formatMoney(t.aguinaldoPeriod, t.currency)}</td>
                    <td className="px-2 py-2 text-right">{formatMoney(t.aguinaldoAccumulated, t.currency)}</td>
                  </tr>
                ))}
              </tfoot>
            </table>
          </div>
          <p className="mb-4 text-xs text-slate-500">
            H. ord. y H. ext. son de días normales; las horas en feriado de pago obligatorio o en el día de descanso van en &quot;H. feriado&quot; y se pagan dobles (las extras de ese día, triples: pendiente de validar). Las horas nocturnas son informativas. La carga real (cargas / bruto) sirve para calibrar el % de carga del cotizador.
          </p>

          <h2 className="mb-2 text-lg font-semibold">Detalle por persona</h2>
          <div className="space-y-2">
            {report.rows.map((r) => (
              <details key={`${r.personId}-${r.currency}-d`} className="rounded-xl border border-slate-200 bg-white p-3">
                <summary className="cursor-pointer font-medium">
                  {r.personName} · {r.entries.length} turno(s)
                  {r.weeklyWarnings.length > 0 && <span className="ml-2 text-amber-700">· semana sobre el límite</span>}
                </summary>
                {r.weeklyWarnings.map((w) => (
                  <p key={w.weekStart} className="mt-2 text-sm text-amber-800">
                    Semana del {formatDate(w.weekStart)}: {formatHours(w.hours)} h (límite {formatHours(w.limitHours)} h).
                  </p>
                ))}
                <div className="mt-2 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="text-left text-slate-600">
                      <tr>
                        <th className="py-1 pr-3">Fecha</th>
                        <th className="py-1 pr-3">Horario</th>
                        <th className="py-1 pr-3">Jornada</th>
                        <th className="py-1 pr-3 text-right">Horas</th>
                        <th className="py-1 pr-3 text-right">Extra</th>
                        <th className="py-1 pr-3 text-right">Feriado</th>
                        <th className="py-1 pr-3 text-right">Bruto</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {r.entries.map((p) => (
                        <tr key={p.entry.id}>
                          <td className="py-1 pr-3">{formatDate(p.entry.workDate)}</td>
                          <td className="py-1 pr-3">
                            {p.entry.startTime ? formatTimeRange(p.entry.startTime, p.entry.endTime, timeFormat) : 'sin horario'}
                            {p.pay.holidayNames.length > 0 && <span className="ml-1 text-emerald-700">({p.pay.holidayNames.join(', ')})</span>}
                          </td>
                          <td className="py-1 pr-3">{p.pay.shift.jornada}</td>
                          <td className="py-1 pr-3 text-right">{formatMinutesAsHours(p.pay.shift.workedMinutes)}</td>
                          <td className="py-1 pr-3 text-right">{formatMinutesAsHours(p.pay.overtimeMinutes)}</td>
                          <td className="py-1 pr-3 text-right">{formatMinutesAsHours(p.pay.doubleDayMinutes)}</td>
                          <td className="py-1 pr-3 text-right">{formatMoney(p.pay.grossPay, p.currency)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            ))}
          </div>
        </>
      )}
    </>
  );
}
