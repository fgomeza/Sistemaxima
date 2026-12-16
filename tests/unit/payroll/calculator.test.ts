import { describe, expect, it } from 'vitest';
import { calculateShift } from '@/domain/payroll/calculator';
import type { Jornada } from '@/domain/payroll/policy';
import { policy as basePolicy } from './fixtures';

// The cases of Fran's "Salarios Jornadas" sheet (columns C–L), with ₡2 000 per hour and the
// hourly rate by jornada (Anexo B #5: nocturna × 8/6, mixta × 8/7). Hours come from the sheet's
// formulas; column J's expected day and night hours in the sheet were copied from column I and
// are corrected here (6 day h, 3 night h). Pay is the sheet's formulas with the hourly rate fixed.
const policy = { ...basePolicy, hourlyRateBasis: 'jornada' as const };
const at = (startTime: string, endTime: string, isHoliday = false) =>
  calculateShift({ workDate: '2026-03-02', startTime, endTime, hourlyRate: 2000, isHoliday }, policy);

interface SheetCase {
  col: string;
  start: string;
  end: string;
  jornada: Jornada;
  total: number;
  night: number;
  regular: number;
  regularPay: number;
  overtime: number;
  overtimePay: number;
  pay: number;
}

const cases: SheetCase[] = [
  { col: 'C', start: '13:00', end: '00:00', jornada: 'nocturna', total: 11, night: 5, regular: 6, regularPay: 16000, overtime: 5, overtimePay: 20000, pay: 36000 },
  { col: 'D', start: '08:00', end: '17:00', jornada: 'diurna', total: 9, night: 0, regular: 8, regularPay: 16000, overtime: 1, overtimePay: 3000, pay: 19000 },
  { col: 'E', start: '16:00', end: '22:00', jornada: 'mixta', total: 6, night: 3, regular: 6, regularPay: 13714.29, overtime: 0, overtimePay: 0, pay: 13714.29 },
  { col: 'F', start: '10:00', end: '03:30', jornada: 'nocturna', total: 17.5, night: 8.5, regular: 6, regularPay: 16000, overtime: 11.5, overtimePay: 46000, pay: 62000 },
  { col: 'G', start: '22:00', end: '02:30', jornada: 'nocturna', total: 4.5, night: 4.5, regular: 4.5, regularPay: 12000, overtime: 0, overtimePay: 0, pay: 12000 },
  { col: 'H', start: '18:00', end: '17:00', jornada: 'nocturna', total: 23, night: 10, regular: 6, regularPay: 16000, overtime: 17, overtimePay: 68000, pay: 84000 },
  { col: 'I', start: '23:00', end: '22:00', jornada: 'nocturna', total: 23, night: 9, regular: 6, regularPay: 16000, overtime: 17, overtimePay: 68000, pay: 84000 },
  { col: 'J', start: '13:00', end: '22:00', jornada: 'mixta', total: 9, night: 3, regular: 7, regularPay: 16000, overtime: 2, overtimePay: 6857.14, pay: 22857.14 },
  { col: 'K', start: '03:00', end: '15:00', jornada: 'mixta', total: 12, night: 2, regular: 7, regularPay: 16000, overtime: 5, overtimePay: 17142.86, pay: 33142.86 },
  { col: 'L', start: '06:00', end: '19:00', jornada: 'diurna', total: 13, night: 0, regular: 8, regularPay: 16000, overtime: 5, overtimePay: 15000, pay: 31000 },
];

describe('Calculadora de jornada: Salarios Jornadas sheet cases (PR-001…PR-005)', () => {
  it.each(cases)('column $col: $start–$end is $jornada and pays ₡$pay', (c) => {
    const r = at(c.start, c.end);
    expect(r.jornada).toBe(c.jornada);
    expect(r.totalMinutes).toBe(c.total * 60);
    expect(r.nightMinutes).toBe(c.night * 60);
    expect(r.regularMinutes).toBe(c.regular * 60);
    expect(r.regularPay).toBe(c.regularPay);
    expect(r.overtimeMinutes).toBe(c.overtime * 60);
    expect(r.overtimePay).toBe(c.overtimePay);
    expect(r.totalPay).toBe(c.pay);
  });

  it('shows the base hourly rate and the rate of the jornada (sheet row 40)', () => {
    const r = at('13:00', '00:00');
    expect(r.baseHourlyRate).toBe(2000);
    expect(r.jornadaHourlyRate).toBeCloseTo(2000 * (8 / 6));
  });
});

describe('Calculadora de jornada: holidays (PR-006)', () => {
  it('column C on a holiday doubles regular hours and pays extras at 3 ×, like the sheet with C5 = TRUE', () => {
    const r = at('13:00', '00:00', true);
    expect(r.isHoliday).toBe(true);
    expect(r.regularMinutes).toBe(6 * 60);
    expect(r.regularPay).toBe(32000);
    expect(r.overtimeMinutes).toBe(5 * 60);
    expect(r.overtimePay).toBe(40000);
    expect(r.totalPay).toBe(72000);
  });

  it('Q2.3: a holiday shift that crosses midnight doubles only the hours on the holiday', () => {
    // 20:00–04:00, nocturna (limit 6 h): 4 h on the holiday at 2 ×, 2 h next day at 1 ×, 2 h extra at 1.5 ×.
    const r = at('20:00', '04:00', true);
    const hour = 2000 * (8 / 6);
    expect(r.regularMinutes).toBe(6 * 60);
    expect(r.regularPay).toBe(Math.round((4 * hour * 2 + 2 * hour) * 100) / 100);
    expect(r.overtimePay).toBe(Math.round(2 * hour * 1.5 * 100) / 100);
    expect(r.totalPay).toBe(34666.67);
  });
});

describe('Calculadora de jornada: rounding', () => {
  it('rounds each line to cents and the total is the sum of the rounded lines', () => {
    const r = at('13:00', '22:00');
    expect(r.totalPay).toBe(Math.round((r.regularPay + r.overtimePay) * 100) / 100);
  });
});
