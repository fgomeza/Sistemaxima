import { describe, expect, it } from 'vitest';
import { buildPayrollReport, type ReportEmployment, type ReportTimeEntry } from '@/domain/payroll/report';
import type { PayrollRate } from '@/domain/payroll/contributions';
import { jobLaborCost } from '@/domain/payroll/job-labor';
import { policy } from './fixtures';

const people = [
  { id: 'p1', name: 'Trabajador Uno' },
  { id: 'p2', name: 'Trabajador Dos' },
];
const employments: ReportEmployment[] = [
  {
    personId: 'p1',
    startDate: '2025-01-01',
    endDate: null,
    dailyRate: 16000,
    currency: 'CRC',
    hoursPerDay: 8,
    restWeekday: null,
    ccssInsured: true,
    insInsured: true,
  },
];
const rates: PayrollRate[] = [
  { name: 'Patronal (ficticio)', payer: 'patronal', ratePct: 20, effectiveFrom: '2025-01-01', effectiveTo: '2026-02-28' },
  { name: 'Patronal nueva (ficticio)', payer: 'patronal', ratePct: 25, effectiveFrom: '2026-03-01', effectiveTo: null },
  { name: 'Obrera (ficticio)', payer: 'obrera', ratePct: 10, effectiveFrom: '2025-01-01', effectiveTo: null },
  { name: 'INS (ficticio)', payer: 'ins', ratePct: 2, effectiveFrom: '2025-01-01', effectiveTo: null },
];

let n = 0;
const entry = (personId: string, workDate: string, startTime: string, endTime: string, jobId: string | null = 'j1'): ReportTimeEntry => ({
  id: `e${++n}`,
  personId,
  jobId,
  workDate,
  startTime,
  endTime,
  breakMinutes: 0,
  hours: null,
  isMakeUp: false,
  notes: null,
});

describe('payroll report', () => {
  const entries = [
    entry('p1', '2025-12-10', '07:00', '15:00'), // aguinaldo period, before the report period
    entry('p1', '2026-02-27', '07:00', '15:00'), // old patronal rate
    entry('p1', '2026-03-02', '07:00', '17:00'),
    entry('p1', '2026-03-03', '18:00', '02:00'),
    entry('p2', '2026-03-04', '07:00', '15:00'), // no employment
  ];
  const report = buildPayrollReport({
    from: '2026-03-01',
    to: '2026-03-31',
    entries,
    people,
    employments,
    holidays: [],
    rates,
    policy,
  });

  it('adds hours and pay of the period per person', () => {
    expect(report.rows).toHaveLength(1);
    const row = report.rows[0];
    expect(row.days).toBe(2);
    expect(row.ordinaryHours).toBe(14);
    expect(row.overtimeHours).toBe(4);
    expect(row.nightHours).toBe(7);
    expect(row.ordinaryPay).toBe(28000);
    expect(row.overtimePay).toBe(12000);
    expect(row.grossPay).toBe(40000);
  });

  it('PR-008 applies the rates in force on each work date, split by payer', () => {
    const row = report.rows[0];
    expect(row.contributions).toEqual({ patronal: 10000, obrera: 4000, ins: 800 });
    expect(report.totals[0].burdenPct).toBe(37);
  });

  it('PR-007 aguinaldo of the period and accumulated since 1 December', () => {
    const row = report.rows[0];
    expect(row.aguinaldoPeriod).toBeCloseTo(40000 / 12, 2);
    expect(row.aguinaldoAccumulated).toBeCloseTo((16000 + 16000 + 40000) / 12, 2);
  });

  it('lists entries without employment as unpriced', () => {
    expect(report.unpricedEntries.map((e) => e.personId)).toEqual(['p2']);
  });

  it('Q2.13 filters by person', () => {
    const r = buildPayrollReport({ from: '2026-03-01', to: '2026-03-31', entries, people, employments, holidays: [], rates, policy, personId: 'p2' });
    expect(r.rows).toHaveLength(0);
  });

  it('aguinaldo accumulated: ₡200 000 per month from December to March is ₡800 000', () => {
    // 4 months × ₡2 400 000 gross (= ₡200 000 aguinaldo each): 150 diurna days of 8 h at ₡16 000 per month.
    const monthly: ReportTimeEntry[] = [];
    for (const month of ['2025-12', '2026-01', '2026-02', '2026-03']) {
      for (let d = 1; d <= 25; d++) {
        for (let k = 0; k < 6; k++) {
          monthly.push({ ...entry('p1', `${month}-${String(d).padStart(2, '0')}`, '07:00', '15:00'), hours: null });
        }
      }
    }
    const r = buildPayrollReport({ from: '2026-03-01', to: '2026-03-31', entries: monthly, people, employments, holidays: [], rates: [], policy });
    expect(r.rows[0].aguinaldoPeriod).toBe(200_000);
    expect(r.rows[0].aguinaldoAccumulated).toBe(800_000);
  });

  it('PR-009 warns when weekly hours exceed the limit', () => {
    const week = ['2026-03-02', '2026-03-03', '2026-03-04', '2026-03-05', '2026-03-06'].map((d) => entry('p1', d, '06:00', '17:00'));
    const r = buildPayrollReport({ from: '2026-03-01', to: '2026-03-31', entries: week, people, employments, holidays: [], rates: [], policy });
    expect(r.rows[0].weeklyWarnings).toEqual([{ weekStart: '2026-03-02', hours: 55, limitHours: 48 }]);
  });

  it('Q2.12 job labor cost separates ordinary, overtime and night time', () => {
    const cost = jobLaborCost(report.rows[0].entries);
    expect(cost).toHaveLength(1);
    expect(cost[0].overtimePay).toBe(12000);
    expect(cost[0].nightHours).toBe(7);
    expect(cost[0].totalCost).toBe(40000 + 14800);
  });
});
