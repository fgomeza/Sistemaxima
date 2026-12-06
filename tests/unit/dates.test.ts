import { describe, expect, it } from 'vitest';
import { addDays, isValidDate, lastOfMonth, parseTime, todayInCostaRica, weekStart } from '@/domain/dates';

describe('dates', () => {
  it('parses local times', () => {
    expect(parseTime('19:00')).toBe(1140);
    expect(parseTime('05:30:00')).toBe(330);
    expect(() => parseTime('25:00')).toThrow();
  });
  it('does calendar arithmetic', () => {
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01');
    expect(lastOfMonth('2028-02-10')).toBe('2028-02-29');
    expect(weekStart('2026-03-08')).toBe('2026-03-02');
    expect(isValidDate('2026-02-30')).toBe(false);
  });
  it('Q6.6 today is computed in Costa Rica time (UTC−6)', () => {
    expect(todayInCostaRica(new Date('2026-03-03T03:00:00Z'))).toBe('2026-03-02');
  });
});
