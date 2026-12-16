// Calculadora de jornada: the summary of Fran's "Salarios Jornadas" sheet (B53:D62) for one
// shift, built on the same rules as the payroll report (PR-001…PR-006), so both always agree.
import { roundMoney } from '../money';
import { computeEntryPay, indexHolidays, type EmploymentTerms } from './pay';
import type { Jornada, PayrollPolicy } from './policy';

export interface CalculatorInput {
  /** Start date of the shift; only matters to place the holiday (Q2.3). */
  workDate: string;
  startTime: string;
  endTime: string;
  /** Base pay per hour of a diurna jornada (sheet C4). */
  hourlyRate: number;
  /** The start date is a mandatory paid holiday (sheet C5). */
  isHoliday: boolean;
}

export interface CalculatorResult {
  startTime: string;
  endTime: string;
  totalMinutes: number;
  regularMinutes: number;
  regularPay: number;
  overtimeMinutes: number;
  overtimePay: number;
  nightMinutes: number;
  jornada: Jornada;
  isHoliday: boolean;
  baseHourlyRate: number;
  /** PR-004: the ordinary hour of this jornada (sheet row 40). */
  jornadaHourlyRate: number;
  /** Sum of the rounded lines, so the summary adds up. */
  totalPay: number;
}

export function calculateShift(input: CalculatorInput, policy: PayrollPolicy): CalculatorResult {
  // The base hourly rate is the hour of a diurna jornada: daily rate = rate × diurna limit.
  // With hourlyRateBasis 'jornada' that gives rate × 8/6 (nocturna) and × 8/7 (mixta).
  const diurnaHours = policy.dailyLimitMinutes.diurna / 60;
  const terms: EmploymentTerms = {
    dailyRate: input.hourlyRate * diurnaHours,
    currency: 'CRC',
    hoursPerDay: diurnaHours,
    restWeekday: null,
  };
  const holidays = indexHolidays(
    input.isHoliday ? [{ date: input.workDate, name: 'Feriado', isMandatoryPaid: true }] : [],
  );
  const pay = computeEntryPay(
    { workDate: input.workDate, startTime: input.startTime, endTime: input.endTime, breakMinutes: 0, hours: null },
    terms,
    holidays,
    policy,
  );

  const regularPay = roundMoney(pay.ordinaryPay + pay.doubleDayPay - pay.doubleDayOvertimePay);
  const overtimePay = roundMoney(pay.overtimePay + pay.doubleDayOvertimePay);
  return {
    startTime: input.startTime,
    endTime: input.endTime,
    totalMinutes: pay.shift.workedMinutes,
    regularMinutes: pay.shift.ordinaryMinutes,
    regularPay,
    overtimeMinutes: pay.shift.overtimeMinutes,
    overtimePay,
    nightMinutes: pay.shift.nightMinutes,
    jornada: pay.shift.jornada,
    isHoliday: input.isHoliday,
    baseHourlyRate: input.hourlyRate,
    jornadaHourlyRate: pay.hourlyRate,
    totalPay: roundMoney(regularPay + overtimePay),
  };
}
