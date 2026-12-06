// PR-008 social charges: gross × rates in force on the work date, split by payer (Q2.9).
// The company absorbs the worker's share (DR-023). Aguinaldo pays no charges.

export type RatePayer = 'patronal' | 'obrera' | 'ins';
export const RATE_PAYERS: readonly RatePayer[] = ['patronal', 'obrera', 'ins'];

export interface PayrollRate {
  name: string;
  payer: RatePayer;
  /** Percentage, e.g. 10.5 for 10.5 %. */
  ratePct: number;
  effectiveFrom: string;
  effectiveTo: string | null;
}

export type ContributionTotals = Record<RatePayer, number>;

export function emptyContributions(): ContributionTotals {
  return { patronal: 0, obrera: 0, ins: 0 };
}

export function ratesInForce(rates: PayrollRate[], date: string): PayrollRate[] {
  return rates.filter(
    (r) => r.effectiveFrom <= date && (r.effectiveTo === null || r.effectiveTo >= date),
  );
}

export interface Coverage {
  ccssInsured: boolean;
  insInsured: boolean;
}

export function contributionsFor(
  gross: number,
  date: string,
  rates: PayrollRate[],
  coverage: Coverage,
): ContributionTotals {
  const out = emptyContributions();
  for (const r of ratesInForce(rates, date)) {
    const covered = r.payer === 'ins' ? coverage.insInsured : coverage.ccssInsured;
    if (covered) out[r.payer] += (gross * r.ratePct) / 100;
  }
  return out;
}

/** Real burden % of a period: all charges / gross (used to calibrate labor_burden_pct). */
export function burdenPct(gross: number, c: ContributionTotals): number | null {
  if (gross <= 0) return null;
  return ((c.patronal + c.obrera + c.ins) / gross) * 100;
}
