// Display formatting for Costa Rica (UI in Spanish).
import type { Currency } from '@/domain/money';
import { toTimeParts, type TimeFormat } from '@/domain/time-of-day';

const moneyFormats: Record<Currency, Intl.NumberFormat> = {
  CRC: new Intl.NumberFormat('es-CR', { style: 'currency', currency: 'CRC', maximumFractionDigits: 2 }),
  USD: new Intl.NumberFormat('es-CR', { style: 'currency', currency: 'USD' }),
};

export function formatMoney(amount: number | null | undefined, currency: Currency): string {
  if (amount === null || amount === undefined) return '—';
  return moneyFormats[currency].format(amount);
}

const hoursFormat = new Intl.NumberFormat('es-CR', { maximumFractionDigits: 2 });
export function formatHours(hours: number): string {
  return hoursFormat.format(hours);
}

export function formatMinutesAsHours(minutes: number): string {
  return formatHours(Math.round((minutes / 60) * 100) / 100);
}

const dateFormat = new Intl.DateTimeFormat('es-CR', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});
/** Formats an ISO date ('YYYY-MM-DD'), which is a Costa Rica calendar date. */
export function formatDate(date: string | null | undefined): string {
  if (!date) return '—';
  return dateFormat.format(new Date(`${date}T00:00:00Z`));
}

/** A stored time ('HH:MM[:SS]') in the user's format (Q9.4): '07:30' or '7:30 AM'. */
export function formatTimeOfDay(time: string | null | undefined, format: TimeFormat = '24h'): string {
  if (!time) return '—';
  if (format === '24h') return time.slice(0, 5);
  const { hour, minute, period } = toTimeParts(time, '12h');
  return `${hour}:${minute} ${period === 'pm' ? 'PM' : 'AM'}`;
}

/** A shift's start and end: '07:30–16:00', or '7:30 AM – 4:00 PM' (spaced, so 12 h stays readable). */
export function formatTimeRange(start: string | null | undefined, end: string | null | undefined, format: TimeFormat): string {
  return `${formatTimeOfDay(start, format)}${format === '24h' ? '–' : ' – '}${formatTimeOfDay(end, format)}`;
}

export const WEEKDAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

export function formatPct(value: number | null): string {
  return value === null ? '—' : `${hoursFormat.format(value)} %`;
}
