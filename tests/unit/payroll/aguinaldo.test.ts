import { describe, expect, it } from 'vitest';
import { aguinaldoOf, aguinaldoPeriodEnd, aguinaldoPeriodStart } from '@/domain/payroll/aguinaldo';

describe('PR-007 aguinaldo period (Q2.8)', () => {
  it('runs from 1 December of the previous year to 30 November', () => {
    expect(aguinaldoPeriodStart('2026-03-15')).toBe('2025-12-01');
    expect(aguinaldoPeriodEnd('2026-03-15')).toBe('2026-11-30');
    expect(aguinaldoPeriodStart('2026-11-30')).toBe('2025-12-01');
  });

  it('December starts a new period', () => {
    expect(aguinaldoPeriodStart('2026-12-05')).toBe('2026-12-01');
    expect(aguinaldoPeriodEnd('2026-12-05')).toBe('2027-11-30');
  });

  it('is gross / 12', () => {
    expect(aguinaldoOf(2_400_000)).toBe(200_000);
  });
});
