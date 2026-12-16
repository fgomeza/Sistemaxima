import { describe, expect, it } from 'vitest';
import { formatQuoteNumber, quoteTotals } from '@/domain/quotes';

describe('quotes (S-010)', () => {
  it('DR-015 quote totals: subtotal, IVA and total, with a negative discount line', () => {
    const items = [
      { quantity: 3, unit_price: 85000 },
      { quantity: 1, unit_price: 40000 },
      { quantity: 1, unit_price: -15000 },
    ];
    expect(quoteTotals(items, 13)).toEqual({ subtotal: 280000, vat: 36400, total: 316400 });
  });

  it('DR-015 rounds IVA to cents and avoids float drift (USD)', () => {
    const items = [
      { quantity: 1.5, unit_price: 0.1 },
      { quantity: 3, unit_price: 0.2 },
    ];
    // 0.15 + 0.6 = 0.75 exactly; IVA 13 % = 0.0975 → 0.10
    expect(quoteTotals(items, 13)).toEqual({ subtotal: 0.75, vat: 0.1, total: 0.85 });
  });

  it('DR-015 an empty quote totals zero', () => {
    expect(quoteTotals([], 13)).toEqual({ subtotal: 0, vat: 0, total: 0 });
  });

  it('DR-016 quote number format CT-AA-NN (Q4.5)', () => {
    expect(formatQuoteNumber(2026, 12)).toBe('CT-26-12');
    expect(formatQuoteNumber(2027, 3)).toBe('CT-27-03');
    expect(formatQuoteNumber(2027, 104)).toBe('CT-27-104');
  });
});
