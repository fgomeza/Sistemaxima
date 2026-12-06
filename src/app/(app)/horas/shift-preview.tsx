import { Badge } from '@/components/ui/card';
import { addDays } from '@/domain/dates';
import type { Holiday } from '@/domain/payroll/pay';
import type { PayrollPolicy } from '@/domain/payroll/policy';
import { analyzeShift, type ShiftInput } from '@/domain/payroll/shift';
import { formatMinutesAsHours } from '@/lib/format';

const JORNADA_TONE = { diurna: 'amber', mixta: 'blue', nocturna: 'violet' } as const;

/** Live classification of a shift (PR-001…PR-003), same domain code as the report. */
export function ShiftPreview({ input, policy, holidays }: { input: ShiftInput; policy: PayrollPolicy; holidays: Holiday[] }) {
  let a;
  try {
    a = analyzeShift(input, policy);
  } catch {
    return null;
  }
  if (a.workedMinutes <= 0) return null;
  const dates = new Set(a.segments.map((s) => s.date));
  const holidayHit = holidays.filter((h) => h.isMandatoryPaid && dates.has(h.date));
  const crossesMidnight = dates.has(addDays(input.workDate, 1));
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <Badge tone={JORNADA_TONE[a.jornada]}>{a.jornada}</Badge>
      <span>{formatMinutesAsHours(a.workedMinutes)} h</span>
      {a.overtimeMinutes > 0 && <Badge tone="red">{formatMinutesAsHours(a.overtimeMinutes)} h extra</Badge>}
      {a.nightMinutes > 0 && <span className="text-slate-600">{formatMinutesAsHours(a.nightMinutes)} h nocturnas</span>}
      {crossesMidnight && <span className="text-slate-600">· termina al día siguiente</span>}
      {holidayHit.map((h) => (
        <Badge key={h.date} tone="green">Feriado: {h.name} (doble)</Badge>
      ))}
    </div>
  );
}
