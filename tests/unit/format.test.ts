import { describe, expect, it } from 'vitest';
import { formatTimeOfDay, formatTimeRange } from '@/lib/format';

// Q9.4: screens show times in the user's format; 24 h is the default.

describe('formatTimeOfDay', () => {
  it('24 h by default, seconds dropped', () => {
    expect(formatTimeOfDay('07:30:00')).toBe('07:30');
    expect(formatTimeOfDay('19:05', '24h')).toBe('19:05');
    expect(formatTimeOfDay(null)).toBe('—');
  });

  it('12 h with AM and PM', () => {
    expect(formatTimeOfDay('07:30:00', '12h')).toBe('7:30 AM');
    expect(formatTimeOfDay('19:05', '12h')).toBe('7:05 PM');
    expect(formatTimeOfDay('00:15', '12h')).toBe('12:15 AM');
    expect(formatTimeOfDay('12:00', '12h')).toBe('12:00 PM');
    expect(formatTimeOfDay(undefined, '12h')).toBe('—');
  });
});

describe('formatTimeRange', () => {
  it('24 h as before', () => {
    expect(formatTimeRange('07:30:00', '16:00:00', '24h')).toBe('07:30–16:00');
  });

  it('12 h with spaces around the dash', () => {
    expect(formatTimeRange('20:00', '04:00', '12h')).toBe('8:00 PM – 4:00 AM');
  });
});
