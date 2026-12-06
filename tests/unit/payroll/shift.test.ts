import { describe, expect, it } from 'vitest';
import { analyzeShift, classifyJornada } from '@/domain/payroll/shift';
import { policy, shift } from './fixtures';

describe('PR-002 jornada classification and PR-003 daily overtime', () => {
  it('18:00–02:00 is nocturna: 7 night hours, 6 ordinary + 2 overtime', () => {
    const a = analyzeShift(shift('2026-03-02', '18:00', '02:00'), policy);
    expect(a.workedMinutes).toBe(480);
    expect(a.nightMinutes).toBe(420);
    expect(a.jornada).toBe('nocturna');
    expect(a.ordinaryMinutes).toBe(360);
    expect(a.overtimeMinutes).toBe(120);
  });

  it('14:00–22:00 is mixta: 3 night hours, 7 ordinary + 1 overtime', () => {
    const a = analyzeShift(shift('2026-03-02', '14:00', '22:00'), policy);
    expect(a.nightMinutes).toBe(180);
    expect(a.jornada).toBe('mixta');
    expect(a.ordinaryMinutes).toBe(420);
    expect(a.overtimeMinutes).toBe(60);
  });

  it('07:00–17:00 is diurna: 8 ordinary + 2 overtime', () => {
    const a = analyzeShift(shift('2026-03-02', '07:00', '17:00'), policy);
    expect(a.jornada).toBe('diurna');
    expect(a.ordinaryMinutes).toBe(480);
    expect(a.overtimeMinutes).toBe(120);
  });

  it('a mixed shift with exactly 3.5 night hours counts as nocturna', () => {
    const a = analyzeShift(shift('2026-03-02', '15:30', '22:30'), policy);
    expect(a.nightMinutes).toBe(210);
    expect(a.jornada).toBe('nocturna');
  });

  it('early morning hours before 05:00 are night hours', () => {
    const a = analyzeShift(shift('2026-03-02', '04:00', '12:00'), policy);
    expect(a.nightMinutes).toBe(60);
    expect(a.jornada).toBe('mixta');
  });

  it('a shift entirely at night is nocturna even if short', () => {
    expect(classifyJornada(120, 120, policy)).toBe('nocturna');
  });
});

describe('PR-001 shift split across midnight (Q2.3)', () => {
  it('20:00–04:00 belongs to the start date and splits 4 h + 4 h by calendar date', () => {
    const a = analyzeShift(shift('2026-03-02', '20:00', '04:00'), policy);
    expect(a.segments).toEqual([
      { date: '2026-03-02', minutes: 240 },
      { date: '2026-03-03', minutes: 240 },
    ]);
    // Ordinary time comes first: 6 h nocturna limit → 4 h on day 1, 2 h on day 2.
    expect(a.ordinaryByDate).toEqual([
      { date: '2026-03-02', minutes: 240 },
      { date: '2026-03-03', minutes: 120 },
    ]);
    expect(a.overtimeByDate).toEqual([{ date: '2026-03-03', minutes: 120 }]);
  });

  it('a break is spread proportionally over the shift', () => {
    const a = analyzeShift(shift('2026-03-02', '07:00', '17:00', 60), policy);
    expect(a.workedMinutes).toBe(540);
    expect(a.overtimeMinutes).toBe(60);
  });

  it('entries with only total hours are day work on the work date', () => {
    const a = analyzeShift(
      { workDate: '2026-03-02', startTime: null, endTime: null, breakMinutes: 0, hours: 9 },
      policy,
    );
    expect(a.jornada).toBe('diurna');
    expect(a.overtimeMinutes).toBe(60);
    expect(a.hasTimes).toBe(false);
  });
});
