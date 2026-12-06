import type { PayrollPolicy } from '@/domain/payroll/policy';

// Same values as the seeded payroll_settings row (docs/reglas-de-negocio/legislacion-laboral-cr.md).
export const policy: PayrollPolicy = {
  nightStartMinute: 19 * 60,
  nightEndMinute: 5 * 60,
  mixedToNightThresholdMinutes: 3.5 * 60,
  dailyLimitMinutes: { diurna: 8 * 60, mixta: 7 * 60, nocturna: 6 * 60 },
  weeklyLimitMinutes: { diurna: 48 * 60, mixta: 42 * 60, nocturna: 36 * 60 },
  overtimeMultiplier: 1.5,
  holidayMultiplier: 2,
  holidayOvertimeMultiplier: 3,
  restDayMultiplier: 2,
  hourlyRateBasis: 'contrato',
};

export const shift = (workDate: string, startTime: string, endTime: string, breakMinutes = 0) => ({
  workDate,
  startTime,
  endTime,
  breakMinutes,
  hours: null,
});
