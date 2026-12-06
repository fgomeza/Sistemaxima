import { describe, expect, it } from 'vitest';
import type { PayrollReport } from '@/domain/payroll/report';
import { EXPORT_COLUMNS, reportToCsv, reportToRows } from '@/lib/payroll-export';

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
