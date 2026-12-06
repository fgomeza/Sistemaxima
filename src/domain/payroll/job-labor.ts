// Labor cost of a job split into ordinary, overtime, night and double-pay time (Q2.12), so
// the cost of overtime and night work is visible and can be charged to the client. It is the
// labor input of DR-026 (job result), which still waits for confirmation.
import { roundMoney, type Currency } from '../money';
import { burdenPct, type ContributionTotals } from './contributions';
import type { PricedEntry } from './report';

export interface JobLaborCost {
  currency: Currency;
  ordinaryHours: number;
  overtimeHours: number;
  nightHours: number;
  doubleDayHours: number;
  ordinaryPay: number;
  overtimePay: number;
  doubleDayPay: number;
  grossPay: number;
  contributions: ContributionTotals;
  /** Gross + charges. */
  totalCost: number;
  burdenPct: number | null;
}

export function jobLaborCost(entries: PricedEntry[]): JobLaborCost[] {
  const byCurrency = new Map<Currency, PricedEntry[]>();
  for (const e of entries) byCurrency.set(e.currency, [...(byCurrency.get(e.currency) ?? []), e]);
  return [...byCurrency.entries()].map(([currency, list]) => {
    const sum = (f: (e: PricedEntry) => number) => list.reduce((acc, e) => acc + f(e), 0);
    const contributions = {
      patronal: roundMoney(sum((e) => e.contributions.patronal)),
      obrera: roundMoney(sum((e) => e.contributions.obrera)),
      ins: roundMoney(sum((e) => e.contributions.ins)),
    };
    const grossPay = roundMoney(sum((e) => e.pay.grossPay));
    const pct = burdenPct(grossPay, contributions);
    return {
      currency,
      ordinaryHours: Math.round((sum((e) => e.pay.ordinaryMinutes) / 60) * 100) / 100,
      overtimeHours: Math.round((sum((e) => e.pay.overtimeMinutes) / 60) * 100) / 100,
      nightHours: Math.round((sum((e) => e.pay.shift.nightMinutes) / 60) * 100) / 100,
      doubleDayHours: Math.round((sum((e) => e.pay.doubleDayMinutes) / 60) * 100) / 100,
      ordinaryPay: roundMoney(sum((e) => e.pay.ordinaryPay)),
      overtimePay: roundMoney(sum((e) => e.pay.overtimePay)),
      doubleDayPay: roundMoney(sum((e) => e.pay.doubleDayPay)),
      grossPay,
      contributions,
      totalCost: roundMoney(grossPay + contributions.patronal + contributions.obrera + contributions.ins),
      burdenPct: pct === null ? null : Math.round(pct * 100) / 100,
    };
  });
}
