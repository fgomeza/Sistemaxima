// PR-004 ordinary hourly rate, PR-005 overtime pay, PR-006 double-pay days (holiday / rest day).
import { weekday } from '../dates';
import type { Currency } from '../money';
import type { PayrollPolicy } from './policy';
import { analyzeShift, type ShiftAnalysis, type ShiftInput } from './shift';

export interface EmploymentTerms {
  dailyRate: number;
  currency: Currency;
  hoursPerDay: number;
  /** 0 = Sunday … 6 = Saturday; null when the rest day is not known (Q2.6). */
  restWeekday: number | null;
}

export interface Holiday {
  date: string;
  name: string;
  isMandatoryPaid: boolean;
}

export interface EntryPay {
  shift: ShiftAnalysis;
  hourlyRate: number;
  /** Minutes on normal days. */
  ordinaryMinutes: number;
  overtimeMinutes: number;
  /** All minutes (ordinary + overtime) worked on a double-pay day. */
  doubleDayMinutes: number;
  /** The overtime part of doubleDayMinutes / doubleDayPay (paid at the holiday overtime multiplier). */
  doubleDayOvertimeMinutes: number;
  doubleDayOvertimePay: number;
  ordinaryPay: number;
  overtimePay: number;
  doubleDayPay: number;
  grossPay: number;
  holidayNames: string[];
}

/** PR-004: daily rate / contracted hours, or / the jornada limit, per `hourlyRateBasis`. */
export function hourlyRate(
  terms: EmploymentTerms,
  shift: ShiftAnalysis,
  policy: PayrollPolicy,
): number {
  const hours =
    policy.hourlyRateBasis === 'jornada' ? shift.limitMinutes / 60 : terms.hoursPerDay;
  return hours > 0 ? terms.dailyRate / hours : 0;
}

type DayKind = 'normal' | 'feriado' | 'descanso';

function dayKind(date: string, terms: EmploymentTerms, holidays: Map<string, Holiday>): DayKind {
  if (holidays.get(date)?.isMandatoryPaid) return 'feriado';
  if (terms.restWeekday !== null && weekday(date) === terms.restWeekday) return 'descanso';
  return 'normal';
}

export function indexHolidays(holidays: Holiday[]): Map<string, Holiday> {
  return new Map(holidays.map((h) => [h.date, h]));
}

export function computeEntryPay(
  input: ShiftInput,
  terms: EmploymentTerms,
  holidays: Map<string, Holiday>,
  policy: PayrollPolicy,
): EntryPay {
  const shift = analyzeShift(input, policy);
  const rate = hourlyRate(terms, shift, policy);
  // Multiply before dividing by 60 to keep whole-hour amounts exact in floating point.
  const amount = (minutes: number, mult: number) => (minutes * rate * mult) / 60;

  let ordinaryMinutes = 0;
  let overtimeMinutes = 0;
  let doubleDayMinutes = 0;
  let doubleDayPay = 0;
  let doubleDayOvertimeMinutes = 0;
  let doubleDayOvertimePay = 0;
  const holidayNames = new Set<string>();

  // PR-006: each calendar date of the shift is paid by its own kind, so the hours after
  // midnight that fall on a holiday are paid double (Q2.3).
  for (const s of shift.ordinaryByDate) {
    const kind = dayKind(s.date, terms, holidays);
    if (kind === 'normal') {
      ordinaryMinutes += s.minutes;
    } else {
      doubleDayMinutes += s.minutes;
      const mult = kind === 'feriado' ? policy.holidayMultiplier : policy.restDayMultiplier;
      doubleDayPay += amount(s.minutes, mult);
      if (kind === 'feriado') holidayNames.add(holidays.get(s.date)!.name);
    }
  }
  for (const s of shift.overtimeByDate) {
    const kind = dayKind(s.date, terms, holidays);
    if (kind === 'normal') {
      overtimeMinutes += s.minutes;
    } else {
      const pay = amount(s.minutes, policy.holidayOvertimeMultiplier);
      doubleDayMinutes += s.minutes;
      doubleDayPay += pay;
      doubleDayOvertimeMinutes += s.minutes;
      doubleDayOvertimePay += pay;
      if (kind === 'feriado') holidayNames.add(holidays.get(s.date)!.name);
    }
  }

  const ordinaryPay = amount(ordinaryMinutes, 1);
  // PR-005: overtime on a normal day is paid at the overtime multiplier (1.5 ×).
  const overtimePay = amount(overtimeMinutes, policy.overtimeMultiplier);

  return {
    shift,
    hourlyRate: rate,
    ordinaryMinutes,
    overtimeMinutes,
    doubleDayMinutes,
    doubleDayOvertimeMinutes,
    doubleDayOvertimePay,
    ordinaryPay,
    overtimePay,
    doubleDayPay,
    grossPay: ordinaryPay + overtimePay + doubleDayPay,
    holidayNames: [...holidayNames],
  };
}
