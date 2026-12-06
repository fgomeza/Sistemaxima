// PR-001 shift split, PR-002 jornada classification, PR-003 daily overtime.
// Provisional rule IDs: the handoff is missing, see docs/preguntas-y-supuestos.md.
import { addDays, parseTime } from '../dates';
import type { Jornada, PayrollPolicy } from './policy';

export interface ShiftInput {
  workDate: string;
  startTime: string | null;
  endTime: string | null;
  breakMinutes: number;
  /** Used only when there are no start/end times (e.g. historical loads), Q2.2. */
  hours: number | null;
}

export interface DateSegment {
  date: string;
  minutes: number;
}

export interface ShiftAnalysis {
  workedMinutes: number;
  nightMinutes: number;
  jornada: Jornada;
  limitMinutes: number;
  ordinaryMinutes: number;
  overtimeMinutes: number;
  /** Worked minutes per calendar date, in chronological order (a shift can cross midnight). */
  segments: DateSegment[];
  /** Ordinary and overtime minutes per calendar date: ordinary time comes first. */
  ordinaryByDate: DateSegment[];
  overtimeByDate: DateSegment[];
  hasTimes: boolean;
}

function overlap(a1: number, a2: number, b1: number, b2: number): number {
  return Math.max(0, Math.min(a2, b2) - Math.max(a1, b1));
}

/** Night minutes in [start, end) where the timeline may run past 1440 (next day). */
export function nightMinutesBetween(start: number, end: number, policy: PayrollPolicy): number {
  let total = 0;
  // Night windows that can intersect a shift of at most 48 h starting on day 0.
  for (let day = -1; day <= 2; day++) {
    const base = day * 1440;
    const wStart = base + policy.nightStartMinute;
    const wEnd = base + 1440 + policy.nightEndMinute;
    total += overlap(start, end, wStart, wEnd);
  }
  return total;
}

/** PR-002: diurna without night time; nocturna if all night or ≥ threshold; otherwise mixta. */
export function classifyJornada(
  workedMinutes: number,
  nightMinutes: number,
  policy: PayrollPolicy,
): Jornada {
  if (nightMinutes <= 0) return 'diurna';
  if (nightMinutes >= workedMinutes || nightMinutes >= policy.mixedToNightThresholdMinutes) {
    return 'nocturna';
  }
  return 'mixta';
}

/** Takes `minutes` from the chronological segments and returns what was taken and what is left. */
function takeFromSegments(segments: DateSegment[], minutes: number) {
  const taken: DateSegment[] = [];
  const rest: DateSegment[] = [];
  let remaining = minutes;
  for (const s of segments) {
    const t = Math.min(s.minutes, Math.max(0, remaining));
    remaining -= t;
    if (t > 0) taken.push({ date: s.date, minutes: t });
    if (s.minutes - t > 0) rest.push({ date: s.date, minutes: s.minutes - t });
  }
  return { taken, rest };
}

export function analyzeShift(input: ShiftInput, policy: PayrollPolicy): ShiftAnalysis {
  let rawMinutes: number;
  let rawNight: number;
  let rawSegments: DateSegment[];
  const hasTimes = input.startTime !== null && input.endTime !== null;

  if (hasTimes) {
    const start = parseTime(input.startTime!);
    let end = parseTime(input.endTime!);
    // PR-001: an end before the start means the shift ends the next day (Q2.3).
    if (end <= start) end += 1440;
    rawMinutes = end - start;
    rawNight = nightMinutesBetween(start, end, policy);
    rawSegments = [
      { date: input.workDate, minutes: Math.min(end, 1440) - start },
      { date: addDays(input.workDate, 1), minutes: Math.max(0, end - 1440) },
    ].filter((s) => s.minutes > 0);
  } else {
    // Entries with only a total are treated as day work on the work date (supuesto).
    rawMinutes = Math.max(0, (input.hours ?? 0) * 60);
    rawNight = 0;
    rawSegments = rawMinutes > 0 ? [{ date: input.workDate, minutes: rawMinutes }] : [];
  }

  // The break is spread proportionally over the shift (supuesto: its exact time is unknown).
  const breakMinutes = hasTimes ? Math.min(Math.max(0, input.breakMinutes), rawMinutes) : 0;
  const factor = rawMinutes > 0 ? (rawMinutes - breakMinutes) / rawMinutes : 0;
  const workedMinutes = rawMinutes - breakMinutes;
  const nightMinutes = rawNight * factor;
  const segments = rawSegments.map((s) => ({ date: s.date, minutes: s.minutes * factor }));

  const jornada = classifyJornada(workedMinutes, nightMinutes, policy);
  const limitMinutes = policy.dailyLimitMinutes[jornada];
  // PR-003: overtime is counted against the daily limit of the shift's jornada (Q2.5).
  const ordinaryMinutes = Math.min(workedMinutes, limitMinutes);
  const overtimeMinutes = Math.max(0, workedMinutes - limitMinutes);
  const { taken: ordinaryByDate, rest: overtimeByDate } = takeFromSegments(
    segments,
    ordinaryMinutes,
  );

  return {
    workedMinutes,
    nightMinutes,
    jornada,
    limitMinutes,
    ordinaryMinutes,
    overtimeMinutes,
    segments,
    ordinaryByDate,
    overtimeByDate,
    hasTimes,
  };
}
