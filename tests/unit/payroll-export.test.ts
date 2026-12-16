import { describe, expect, it } from 'vitest';
import type { PayrollReport, PricedEntry } from '@/domain/payroll/report';
import { EXPORT_COLUMNS, reportToCsv, reportToRows, SHIFT_COLUMNS, shiftRows } from '@/lib/payroll-export';

const report: PayrollReport = {
  from: '2026-03-01',
  to: '2026-03-31',
  aguinaldoFrom: '2025-12-01',
  unpricedEntries: [],
  rows: [
    {
      personId: 'p1',
      personName: 'Pérez, "Uno"',
      currency: 'CRC',
      days: 2,
      ordinaryHours: 14,
      overtimeHours: 4,
      nightHours: 7,
      doubleDayHours: 0,
      ordinaryPay: 28000,
      overtimePay: 12000,
      doubleDayPay: 0,
      grossPay: 40000,
      contributions: { patronal: 10000, obrera: 4000, ins: 800 },
      aguinaldoPeriod: 3333.33,
      aguinaldoAccumulated: 6000,
      weeklyWarnings: [],
      entries: [],
    },
  ],
  totals: [
    {
      currency: 'CRC',
      ordinaryPay: 28000,
      overtimePay: 12000,
      doubleDayPay: 0,
      grossPay: 40000,
      contributions: { patronal: 10000, obrera: 4000, ins: 800 },
      aguinaldoPeriod: 3333.33,
      aguinaldoAccumulated: 6000,
      burdenPct: 37,
    },
  ],
};

describe('Q2.10 payroll export', () => {
  it('has one row per person plus a total per currency', () => {
    const rows = reportToRows(report);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveLength(EXPORT_COLUMNS.length);
    expect(rows[1][0]).toBe('TOTAL');
  });

  it('writes a CSV with BOM and quoted cells', () => {
    const csv = reportToCsv(report);
    expect(csv.startsWith('﻿Persona,')).toBe(true);
    expect(csv).toContain('"Pérez, ""Uno"""');
  });
});

describe('Q9.4 the export keeps 24 h, whatever the user sees on screen', () => {
  it('writes shift times as HH:MM in 24 h', () => {
    const night = {
      entry: { workDate: '2026-03-02', startTime: '20:00:00', endTime: '04:00:00', breakMinutes: 0 },
      pay: { shift: { jornada: 'nocturna', workedMinutes: 480, overtimeMinutes: 120, nightMinutes: 480 }, doubleDayMinutes: 0, grossPay: 20000 },
      currency: 'CRC',
    } as unknown as PricedEntry;
    const rows = shiftRows({ ...report, rows: [{ ...report.rows[0], entries: [night] }] });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toHaveLength(SHIFT_COLUMNS.length);
    expect(rows[0].slice(0, 4)).toEqual(['Pérez, "Uno"', '2026-03-02', '20:00', '04:00']);
  });
});
