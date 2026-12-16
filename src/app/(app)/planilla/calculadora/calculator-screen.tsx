'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Card, PageHeader } from '@/components/ui/card';
import { Checkbox, Field, Input } from '@/components/ui/form';
import { TimeField } from '@/components/ui/time-field';
import { QueryView } from '@/components/ui/query-view';
import { calculateShift, type CalculatorResult } from '@/domain/payroll/calculator';
import type { Jornada, PayrollPolicy } from '@/domain/payroll/policy';
import { useView, views } from '@/hooks/queries';
import { formatMinutesAsHours, formatMoney, formatTimeOfDay } from '@/lib/format';
import { useTimeFormat } from '@/hooks/use-time-format';

const JORNADA_LABEL: Record<Jornada, string> = { diurna: 'Diurna', mixta: 'Mixta', nocturna: 'Nocturna' };

/** Calculadora de jornada: Fran's "Salarios Jornadas" sheet, on the payroll rules in force today. */
export function CalculatorScreen() {
  const query = useView(views.calculator());
  return (
    <>
      <Link href="/planilla" className="mb-2 inline-block text-sm text-brand-700 hover:underline">
        ← Planilla
      </Link>
      <PageHeader title="Calculadora de jornada" description="Clasifica un turno y calcula su pago con los parámetros vigentes." />
      <QueryView query={query} header={false}>
        {({ today, policy }) => <Calculator workDate={today} policy={policy} />}
      </QueryView>
    </>
  );
}

function Calculator({ workDate, policy }: { workDate: string; policy: PayrollPolicy }) {
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [rate, setRate] = useState('');
  const [isHoliday, setIsHoliday] = useState(false);

  const hourlyRate = Number(rate);
  let result: CalculatorResult | null = null;
  if (startTime && endTime && rate !== '' && hourlyRate > 0) {
    try {
      result = calculateShift({ workDate, startTime, endTime, hourlyRate, isHoliday }, policy);
    } catch {
      result = null;
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <div className="grid gap-3 sm:grid-cols-4 sm:items-end">
          <Field label="Entrada" name="entrada">
            {(p) => <TimeField {...p} label="Entrada" value={startTime || null} onChange={(v) => setStartTime(v ?? '')} />}
          </Field>
          <Field label="Salida" name="salida">
            {(p) => <TimeField {...p} label="Salida" value={endTime || null} onChange={(v) => setEndTime(v ?? '')} />}
          </Field>
          <Field label="Salario por hora" name="salario">
            {(p) => (
              <Input {...p} type="number" inputMode="decimal" min="0" step="0.01" value={rate} onChange={(e) => setRate(e.target.value)} />
            )}
          </Field>
          <Checkbox label="Es feriado" checked={isHoliday} onChange={(e) => setIsHoliday(e.target.checked)} />
        </div>
      </Card>
      {result && <Summary r={result} />}
    </div>
  );
}

/** The sheet's summary (B53:D62), in its order and with its labels. */
function Summary({ r }: { r: CalculatorResult }) {
  const timeFormat = useTimeFormat();
  const crc = (n: number) => formatMoney(n, 'CRC');
  const rows: [label: string, value: string, amount?: string][] = [
    ['Inicio de jornada', formatTimeOfDay(r.startTime, timeFormat)],
    ['Fin de jornada', formatTimeOfDay(r.endTime, timeFormat)],
    ['Total de horas', formatMinutesAsHours(r.totalMinutes)],
    ['Horas regulares', formatMinutesAsHours(r.regularMinutes), crc(r.regularPay)],
    ['Horas extras', formatMinutesAsHours(r.overtimeMinutes), crc(r.overtimePay)],
    ['Horas en horario nocturno', formatMinutesAsHours(r.nightMinutes)],
    ['Tipo de jornada', JORNADA_LABEL[r.jornada]],
    ['Feriado', r.isHoliday ? 'Sí' : 'No'],
    ['Salario base por hora', crc(r.baseHourlyRate)],
  ];
  return (
    <Card className="max-w-md">
      <table className="w-full text-sm">
        <tbody className="divide-y divide-slate-100">
          {rows.map(([label, value, amount]) => (
            <tr key={label}>
              <th scope="row" className="py-2 pr-3 text-left font-medium text-slate-700">
                {label}
              </th>
              <td className="py-2 pr-3 text-right tabular-nums">{value}</td>
              <td className="py-2 text-right tabular-nums">{amount ?? ''}</td>
            </tr>
          ))}
          <tr className="text-base font-bold">
            <th scope="row" className="py-2 pr-3 text-left">
              Total
            </th>
            <td />
            <td className="py-2 text-right tabular-nums">{crc(r.totalPay)}</td>
          </tr>
        </tbody>
      </table>
    </Card>
  );
}
