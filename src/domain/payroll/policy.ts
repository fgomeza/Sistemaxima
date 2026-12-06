// Payroll parameters. They come from the dated `payroll_settings` table and are never
// hard-coded (AGENTS.md); tests build their own policy. Values pending validation by the
// accountant are listed in docs/preguntas-y-supuestos.md (Anexo B).

export type Jornada = 'diurna' | 'mixta' | 'nocturna';

/** How the ordinary hourly rate of a day-rate worker is derived (Anexo B #5). */
export type HourlyRateBasis = 'contrato' | 'jornada';

export interface PayrollPolicy {
  /** Night window start/end in minutes after midnight (19:00 → 1140, 05:00 → 300). */
  nightStartMinute: number;
  nightEndMinute: number;
  /** A mixed shift with at least this many night minutes counts as night work (Q2.4). */
  mixedToNightThresholdMinutes: number;
  dailyLimitMinutes: Record<Jornada, number>;
  weeklyLimitMinutes: Record<Jornada, number>;
  overtimeMultiplier: number;
  holidayMultiplier: number;
  /** Overtime worked on a double-pay day (holiday or rest day). Pending (Q2.6). */
  holidayOvertimeMultiplier: number;
  restDayMultiplier: number;
  hourlyRateBasis: HourlyRateBasis;
}
