// Informative payroll report per person and period (Q1.4): it is an input for the accountant
// and Mayu, never a payment. Also the per-person "garantías" report (Q2.13) via personId.
import { weekStart } from '../dates';
import { roundMoney, type Currency } from '../money';
import { aguinaldoOf, aguinaldoPeriodStart } from './aguinaldo';
import {
  burdenPct,
  contributionsFor,
  emptyContributions,
  type ContributionTotals,
  type PayrollRate,
} from './contributions';
import { computeEntryPay, indexHolidays, type EntryPay, type Holiday } from './pay';
import type { Jornada, PayrollPolicy } from './policy';

export interface ReportTimeEntry {
  id: string;
  personId: string;
  jobId: string | null;
  workDate: string;
  startTime: string | null;
  endTime: string | null;
  breakMinutes: number;
  hours: number | null;
  isMakeUp: boolean;
  notes: string | null;
}

export interface ReportEmployment {
  personId: string;
  startDate: string;
  endDate: string | null;
  dailyRate: number;
  currency: Currency;
  hoursPerDay: number;
  restWeekday: number | null;
  ccssInsured: boolean;
  insInsured: boolean;
}

export interface ReportPerson {
  id: string;
  name: string;
}

export interface ReportInput {
  from: string;
  to: string;
  /** Must include every entry from aguinaldoPeriodStart(to) to `to`. */
  entries: ReportTimeEntry[];
  people: ReportPerson[];
  employments: ReportEmployment[];
  holidays: Holiday[];
  rates: PayrollRate[];
  policy: PayrollPolicy;
  personId?: string;
}

export interface PricedEntry {
  entry: ReportTimeEntry;
  pay: EntryPay;
  currency: Currency;
  contributions: ContributionTotals;
}

export interface WeeklyWarning {
  weekStart: string;
  hours: number;
  limitHours: number;
}

export interface ReportRow {
  personId: string;
  personName: string;
  currency: Currency;
  days: number;
  ordinaryHours: number;
  overtimeHours: number;
  nightHours: number;
  doubleDayHours: number;
  ordinaryPay: number;
  overtimePay: number;
  doubleDayPay: number;
  grossPay: number;
  contributions: ContributionTotals;
  aguinaldoPeriod: number;
  aguinaldoAccumulated: number;
  weeklyWarnings: WeeklyWarning[];
  entries: PricedEntry[];
}

export interface ReportTotals {
  currency: Currency;
  ordinaryPay: number;
  overtimePay: number;
  doubleDayPay: number;
  grossPay: number;
  contributions: ContributionTotals;
  aguinaldoPeriod: number;
  aguinaldoAccumulated: number;
  burdenPct: number | null;
}

export interface PayrollReport {
  from: string;
  to: string;
  aguinaldoFrom: string;
  rows: ReportRow[];
  totals: ReportTotals[];
  /** Entries in the period whose person has no employment on that date: not priced. */
  unpricedEntries: ReportTimeEntry[];
}

export function employmentOn(
  employments: ReportEmployment[],
  personId: string,
  date: string,
): ReportEmployment | undefined {
  return employments.find(
    (e) =>
      e.personId === personId && e.startDate <= date && (e.endDate === null || e.endDate >= date),
  );
}

export function priceEntry(
  entry: ReportTimeEntry,
  employments: ReportEmployment[],
  holidays: Map<string, Holiday>,
  rates: PayrollRate[],
  policy: PayrollPolicy,
): PricedEntry | null {
  const emp = employmentOn(employments, entry.personId, entry.workDate);
  if (!emp) return null;
  const pay = computeEntryPay(entry, emp, holidays, policy);
  return {
    entry,
    pay,
    currency: emp.currency,
    contributions: contributionsFor(pay.grossPay, entry.workDate, rates, emp),
  };
}

const r2 = (n: number) => Math.round(n * 100) / 100;

/** PR-009: weekly hours above the week's limit are a warning only (Q2.5). */
function weeklyWarnings(entries: PricedEntry[], policy: PayrollPolicy): WeeklyWarning[] {
  const weeks = new Map<string, { minutes: number; jornadas: Set<Jornada> }>();
  for (const p of entries) {
    const key = weekStart(p.entry.workDate);
    const w = weeks.get(key) ?? { minutes: 0, jornadas: new Set<Jornada>() };
    w.minutes += p.pay.shift.workedMinutes;
    w.jornadas.add(p.pay.shift.jornada);
    weeks.set(key, w);
  }
  const out: WeeklyWarning[] = [];
  for (const [key, w] of [...weeks.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    // The most restrictive limit among the jornadas worked that week (supuesto).
    const limit = Math.min(...[...w.jornadas].map((j) => policy.weeklyLimitMinutes[j]));
    if (w.minutes > limit) out.push({ weekStart: key, hours: r2(w.minutes / 60), limitHours: limit / 60 });
  }
  return out;
}

export function buildPayrollReport(input: ReportInput): PayrollReport {
  const { from, to, policy } = input;
  const aguinaldoFrom = aguinaldoPeriodStart(to);
  const holidays = indexHolidays(input.holidays);
  const names = new Map(input.people.map((p) => [p.id, p.name]));

  const rows = new Map<string, ReportRow>();
  const accumulatedGross = new Map<string, number>();
  const unpricedEntries: ReportTimeEntry[] = [];

  const lower = from < aguinaldoFrom ? from : aguinaldoFrom;
  const relevant = input.entries
    .filter((e) => (input.personId ? e.personId === input.personId : true))
    .filter((e) => e.workDate >= lower && e.workDate <= to)
    .sort((a, b) => a.workDate.localeCompare(b.workDate) || (a.startTime ?? '').localeCompare(b.startTime ?? ''));

  for (const entry of relevant) {
    const inPeriod = entry.workDate >= from;
    const priced = priceEntry(entry, input.employments, holidays, input.rates, policy);
    if (!priced) {
      if (inPeriod) unpricedEntries.push(entry);
      continue;
    }
    const key = `${entry.personId}|${priced.currency}`;
    if (entry.workDate >= aguinaldoFrom) {
      accumulatedGross.set(key, (accumulatedGross.get(key) ?? 0) + priced.pay.grossPay);
    }
    if (!inPeriod) continue;

    let row = rows.get(key);
    if (!row) {
      row = {
        personId: entry.personId,
        personName: names.get(entry.personId) ?? '—',
        currency: priced.currency,
        days: 0,
        ordinaryHours: 0,
        overtimeHours: 0,
        nightHours: 0,
        doubleDayHours: 0,
        ordinaryPay: 0,
        overtimePay: 0,
        doubleDayPay: 0,
        grossPay: 0,
        contributions: emptyContributions(),
        aguinaldoPeriod: 0,
        aguinaldoAccumulated: 0,
        weeklyWarnings: [],
        entries: [],
      };
      rows.set(key, row);
    }
    row.entries.push(priced);
  }

  const out: ReportRow[] = [];
  for (const [key, row] of rows) {
    const p = row.entries;
    const sum = (f: (e: PricedEntry) => number) => p.reduce((acc, e) => acc + f(e), 0);
    row.days = new Set(p.map((e) => e.entry.workDate)).size;
    row.ordinaryHours = r2(sum((e) => e.pay.ordinaryMinutes) / 60);
    row.overtimeHours = r2(sum((e) => e.pay.overtimeMinutes) / 60);
    row.nightHours = r2(sum((e) => e.pay.shift.nightMinutes) / 60);
    row.doubleDayHours = r2(sum((e) => e.pay.doubleDayMinutes) / 60);
    const gross = sum((e) => e.pay.grossPay);
    row.ordinaryPay = roundMoney(sum((e) => e.pay.ordinaryPay));
    row.overtimePay = roundMoney(sum((e) => e.pay.overtimePay));
    row.doubleDayPay = roundMoney(sum((e) => e.pay.doubleDayPay));
    row.grossPay = roundMoney(gross);
    row.contributions = {
      patronal: roundMoney(sum((e) => e.contributions.patronal)),
      obrera: roundMoney(sum((e) => e.contributions.obrera)),
      ins: roundMoney(sum((e) => e.contributions.ins)),
    };
    row.aguinaldoPeriod = roundMoney(aguinaldoOf(gross));
    row.aguinaldoAccumulated = roundMoney(aguinaldoOf(accumulatedGross.get(key) ?? 0));
    row.weeklyWarnings = weeklyWarnings(p, policy);
    out.push(row);
  }
  out.sort((a, b) => a.personName.localeCompare(b.personName, 'es') || a.currency.localeCompare(b.currency));

  const totals = new Map<Currency, ReportTotals>();
  for (const row of out) {
    const t = totals.get(row.currency) ?? {
      currency: row.currency,
      ordinaryPay: 0,
      overtimePay: 0,
      doubleDayPay: 0,
      grossPay: 0,
      contributions: emptyContributions(),
      aguinaldoPeriod: 0,
      aguinaldoAccumulated: 0,
      burdenPct: null,
    };
    t.ordinaryPay = roundMoney(t.ordinaryPay + row.ordinaryPay);
    t.overtimePay = roundMoney(t.overtimePay + row.overtimePay);
    t.doubleDayPay = roundMoney(t.doubleDayPay + row.doubleDayPay);
    t.grossPay = roundMoney(t.grossPay + row.grossPay);
    t.contributions = {
      patronal: roundMoney(t.contributions.patronal + row.contributions.patronal),
      obrera: roundMoney(t.contributions.obrera + row.contributions.obrera),
      ins: roundMoney(t.contributions.ins + row.contributions.ins),
    };
    t.aguinaldoPeriod = roundMoney(t.aguinaldoPeriod + row.aguinaldoPeriod);
    t.aguinaldoAccumulated = roundMoney(t.aguinaldoAccumulated + row.aguinaldoAccumulated);
    totals.set(row.currency, t);
  }
  for (const t of totals.values()) {
    const pct = burdenPct(t.grossPay, t.contributions);
    t.burdenPct = pct === null ? null : r2(pct);
  }

  return { from, to, aguinaldoFrom, rows: out, totals: [...totals.values()], unpricedEntries };
}
