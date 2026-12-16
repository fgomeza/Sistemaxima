// The two-box time picker's rules (Q9.1–Q9.4, docs/selector-de-hora-plan.md). Pure: the clock is
// passed in. Times are stored as 'HH:MM' in 24 h; the user's format only changes what is shown.
import { TIME_ZONE } from './dates';

export type TimeFormat = '24h' | '12h';
export type Period = 'am' | 'pm' | null;

/** What the user sees in the boxes: raw text, plus AM/PM in 12 h. */
export interface TimeParts {
  hour: string;
  minute: string;
  period: Period;
}

export type ParsedTime =
  | { ok: true; value: string | null }
  | { ok: false; field: 'hour' | 'minute' | 'period'; error: string };

const pad = (n: number) => String(n).padStart(2, '0');
const isDigits = (s: string) => /^\d{1,2}$/.test(s);

/** The boxes' content → 'HH:MM', null when both are empty (Q9.2), or the first error. */
export function parseTimeParts({ hour, minute, period, format }: TimeParts & { format: TimeFormat }): ParsedTime {
  if (hour === '' && minute === '') return { ok: true, value: null };
  if (hour === '') return { ok: false, field: 'hour', error: 'Falta la hora.' };
  const h = Number(hour);
  if (format === '24h' && (!isDigits(hour) || h > 23)) return { ok: false, field: 'hour', error: 'La hora va de 00 a 23.' };
  if (format === '12h' && (!isDigits(hour) || h < 1 || h > 12)) return { ok: false, field: 'hour', error: 'La hora va de 1 a 12.' };
  const m = minute === '' ? 0 : Number(minute);
  if ((minute !== '' && !isDigits(minute)) || m > 59) return { ok: false, field: 'minute', error: 'Los minutos van de 00 a 59.' };
  if (format === '24h') return { ok: true, value: `${pad(h)}:${pad(m)}` };
  // Q9.4: no default; 12 AM is midnight, 12 PM is noon.
  if (period === null) return { ok: false, field: 'period', error: 'Elija AM o PM.' };
  return { ok: true, value: `${pad((h % 12) + (period === 'pm' ? 12 : 0))}:${pad(m)}` };
}

/** A saved time ('HH:MM' or 'HH:MM:SS') → the boxes, for editing. */
export function toTimeParts(value: string | null | undefined, format: TimeFormat): TimeParts {
  const match = value ? /^(\d{2}):(\d{2})/.exec(value) : null;
  if (!match) return { hour: '', minute: '', period: null };
  const h = Number(match[1]);
  if (format === '24h') return { hour: match[1], minute: match[2], period: null };
  return { hour: String(h % 12 === 0 ? 12 : h % 12), minute: match[2], period: h < 12 ? 'am' : 'pm' };
}

/**
 * Whether the hour is finished, so the cursor jumps to the minutes (Q9.1): after two digits, or
 * after one that cannot start a longer hour (24 h: 3–9, since 0x, 1x and 2x exist; 12 h: 2–9).
 */
export function hourIsComplete(text: string, format: TimeFormat): boolean {
  if (text.length >= 2) return true;
  if (text.length === 0) return false;
  return Number(text) > (format === '24h' ? 2 : 1);
}

/** Leaving the field: 7 → 07 in 24 h, empty minutes → 00. Empty or invalid input is left alone. */
export function completeParts(parts: TimeParts, format: TimeFormat): TimeParts {
  const h = Number(parts.hour);
  const hourOk = isDigits(parts.hour) && (format === '24h' ? h <= 23 : h >= 1 && h <= 12);
  const minuteOk = parts.minute === '' || (isDigits(parts.minute) && Number(parts.minute) <= 59);
  if (!hourOk || !minuteOk) return parts;
  return {
    hour: format === '24h' ? pad(h) : String(h),
    minute: pad(parts.minute === '' ? 0 : Number(parts.minute)),
    period: parts.period,
  };
}

/** A pasted or filled '20:00' (also '7.30' or '07:30:00') → hour and minutes; null otherwise. */
export function splitPastedTime(text: string): { hour: string; minute: string } | null {
  const match = /^\s*(\d{1,2})[:.](\d{2})/.exec(text);
  return match ? { hour: match[1], minute: match[2] } : null;
}

const clockFormat = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

/** Q9.2 "Ahora": the current minute in Costa Rica, not in the device's zone ('HH:MM'). */
export function nowTimeInCostaRica(now: Date): string {
  return clockFormat.format(now);
}

/** Position on a wheel that turns around (Q9.1): -1 → last, length → 0. */
export function wrapIndex(i: number, length: number): number {
  return ((i % length) + length) % length;
}
