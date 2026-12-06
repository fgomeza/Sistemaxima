// Money helpers. Amounts always travel with their currency and are never converted (AGENTS.md).

export type Currency = 'CRC' | 'USD';
export const CURRENCIES: readonly Currency[] = ['CRC', 'USD'];

/** Rounds to cents, half away from zero. */
export function roundMoney(value: number): number {
  return Math.sign(value) * Math.round(Math.abs(value) * 100 + Number.EPSILON) / 100;
}
