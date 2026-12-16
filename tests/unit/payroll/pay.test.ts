import { describe, expect, it } from 'vitest';
import { computeEntryPay, indexHolidays, type EmploymentTerms } from '@/domain/payroll/pay';
import { policy, shift } from './fixtures';

const terms: EmploymentTerms = { dailyRate: 16000, currency: 'CRC', hoursPerDay: 8, restWeekday: null };
const noHolidays = indexHolidays([]);

describe('PR-004 hourly rate and PR-005 overtime pay', () => {
  it('pays 8 ordinary hours at daily_rate / hours_per_day and 2 overtime at 1.5 ×', () => {
    const p = computeEntryPay(shift('2026-03-02', '07:00', '17:00'), terms, noHolidays, policy);
    expect(p.hourlyRate).toBe(2000);
    expect(p.ordinaryPay).toBe(16000);
    expect(p.overtimePay).toBe(6000);
    expect(p.grossPay).toBe(22000);
  });

  it("with basis 'jornada' a nocturna hour is daily_rate / 6", () => {
    const p = computeEntryPay(shift('2026-03-02', '22:00', '04:00'), terms, noHolidays, {
      ...policy,
      hourlyRateBasis: 'jornada',
    });
    expect(p.hourlyRate).toBeCloseTo(16000 / 6);
    expect(p.grossPay).toBeCloseTo(16000);
  });
});

describe('PR-006 double-pay days', () => {
  const holidays = indexHolidays([
    { date: '2026-05-01', name: 'Día del Trabajador', isMandatoryPaid: true },
    { date: '2026-08-02', name: 'Virgen de los Ángeles', isMandatoryPaid: false },
  ]);

  it('a mandatory paid holiday pays ordinary time at 2 × and overtime at 3 ×', () => {
    const p = computeEntryPay(shift('2026-05-01', '07:00', '17:00'), terms, holidays, policy);
    expect(p.ordinaryPay).toBe(0);
    expect(p.overtimePay).toBe(0);
    expect(p.doubleDayMinutes).toBe(600);
    expect(p.doubleDayPay).toBe(8 * 2000 * 2 + 2 * 2000 * 3);
    expect(p.holidayNames).toEqual(['Día del Trabajador']);
  });

  it('a holiday that is not of mandatory pay is a normal day', () => {
    const p = computeEntryPay(shift('2026-08-02', '07:00', '15:00'), terms, holidays, policy);
    expect(p.doubleDayMinutes).toBe(0);
    expect(p.grossPay).toBe(16000);
  });

  it('Q2.3: hours after midnight that fall on a holiday are paid double', () => {
    // 20:00 on 30 April to 04:00 on 1 May: 4 h normal + 2 h ordinary and 2 h overtime on the holiday.
    const p = computeEntryPay(shift('2026-04-30', '20:00', '04:00'), terms, holidays, policy);
    expect(p.ordinaryMinutes).toBe(240);
    expect(p.overtimeMinutes).toBe(0);
    expect(p.doubleDayMinutes).toBe(240);
    expect(p.ordinaryPay).toBe(4 * 2000);
    expect(p.doubleDayPay).toBe(2 * 2000 * 2 + 2 * 2000 * 3);
  });

  it('keeps the overtime part of double-pay time apart, so ordinary and extra can be shown separately', () => {
    const p = computeEntryPay(shift('2026-05-01', '07:00', '17:00'), terms, holidays, policy);
    expect(p.doubleDayMinutes).toBe(600);
    expect(p.doubleDayOvertimeMinutes).toBe(120);
    expect(p.doubleDayOvertimePay).toBe(2 * 2000 * 3);
  });

  it('the rest day worked is paid double when the rest weekday is known', () => {
    // 2026-03-08 is a Sunday.
    const p = computeEntryPay(
      shift('2026-03-08', '07:00', '15:00'),
      { ...terms, restWeekday: 0 },
      noHolidays,
      policy,
    );
    expect(p.doubleDayPay).toBe(32000);
  });
});
