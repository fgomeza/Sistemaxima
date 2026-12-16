import { describe, expect, it } from 'vitest';
import {
  completeParts,
  hourIsComplete,
  nowTimeInCostaRica,
  parseTimeParts,
  splitPastedTime,
  toTimeParts,
  wrapIndex,
} from '@/domain/time-of-day';

// Q9.1–Q9.4: the two-box time picker (docs/selector-de-hora-plan.md).

describe('Q9.1 parseTimeParts', () => {
  const p24 = (hour: string, minute: string) => parseTimeParts({ hour, minute, period: null, format: '24h' });

  it('reads hour and minutes as HH:MM', () => {
    expect(p24('7', '30')).toEqual({ ok: true, value: '07:30' });
    expect(p24('20', '05')).toEqual({ ok: true, value: '20:05' });
    expect(p24('00', '00')).toEqual({ ok: true, value: '00:00' });
  });

  it('Q9.2 both boxes empty means no time', () => {
    expect(p24('', '')).toEqual({ ok: true, value: null });
  });

  it('an hour with empty minutes is on the hour', () => {
    expect(p24('16', '')).toEqual({ ok: true, value: '16:00' });
  });

  it('minutes without an hour ask for the hour', () => {
    expect(p24('', '30')).toEqual({ ok: false, field: 'hour', error: 'Falta la hora.' });
  });

  it('rejects hours and minutes out of range', () => {
    expect(p24('24', '00')).toEqual({ ok: false, field: 'hour', error: 'La hora va de 00 a 23.' });
    expect(p24('07', '60')).toEqual({ ok: false, field: 'minute', error: 'Los minutos van de 00 a 59.' });
  });

  it('Q9.4 in 12 h, AM or PM must be chosen', () => {
    expect(parseTimeParts({ hour: '7', minute: '30', period: null, format: '12h' })).toEqual({
      ok: false,
      field: 'period',
      error: 'Elija AM o PM.',
    });
    expect(parseTimeParts({ hour: '13', minute: '00', period: 'pm', format: '12h' })).toEqual({
      ok: false,
      field: 'hour',
      error: 'La hora va de 1 a 12.',
    });
    expect(parseTimeParts({ hour: '0', minute: '00', period: 'am', format: '12h' }).ok).toBe(false);
  });

  it('Q9.4 12 AM is midnight and 12 PM is noon', () => {
    const p12 = (hour: string, period: 'am' | 'pm') => parseTimeParts({ hour, minute: '15', period, format: '12h' });
    expect(p12('12', 'am')).toEqual({ ok: true, value: '00:15' });
    expect(p12('12', 'pm')).toEqual({ ok: true, value: '12:15' });
    expect(p12('7', 'am')).toEqual({ ok: true, value: '07:15' });
    expect(p12('7', 'pm')).toEqual({ ok: true, value: '19:15' });
  });
});

describe('toTimeParts (editing a saved time)', () => {
  it('splits a stored time, seconds included', () => {
    expect(toTimeParts('07:30:00', '24h')).toEqual({ hour: '07', minute: '30', period: null });
    expect(toTimeParts('07:33', '24h')).toEqual({ hour: '07', minute: '33', period: null });
  });

  it('Q9.4 in 12 h, AM or PM comes from the saved value', () => {
    expect(toTimeParts('19:05', '12h')).toEqual({ hour: '7', minute: '05', period: 'pm' });
    expect(toTimeParts('00:10', '12h')).toEqual({ hour: '12', minute: '10', period: 'am' });
    expect(toTimeParts('12:00', '12h')).toEqual({ hour: '12', minute: '00', period: 'pm' });
  });

  it('an empty value gives empty boxes', () => {
    expect(toTimeParts(null, '24h')).toEqual({ hour: '', minute: '', period: null });
  });
});

describe('Q9.1 hourIsComplete (jump to the minutes)', () => {
  it('jumps after two digits', () => {
    expect(hourIsComplete('07', '24h')).toBe(true);
    expect(hourIsComplete('20', '24h')).toBe(true);
  });

  it('jumps after one digit that cannot start another hour', () => {
    expect(hourIsComplete('7', '24h')).toBe(true);
    expect(hourIsComplete('3', '24h')).toBe(true);
    expect(hourIsComplete('2', '12h')).toBe(true);
  });

  it('waits when the digit can start a longer hour', () => {
    expect(hourIsComplete('1', '24h')).toBe(false);
    expect(hourIsComplete('2', '24h')).toBe(false);
    expect(hourIsComplete('0', '24h')).toBe(false);
    expect(hourIsComplete('1', '12h')).toBe(false);
    expect(hourIsComplete('', '24h')).toBe(false);
  });
});

describe('completeParts (leaving the field)', () => {
  it('pads the hour in 24 h and fills empty minutes', () => {
    expect(completeParts({ hour: '7', minute: '', period: null }, '24h')).toEqual({ hour: '07', minute: '00', period: null });
    expect(completeParts({ hour: '7', minute: '5', period: null }, '24h')).toEqual({ hour: '07', minute: '05', period: null });
  });

  it('keeps the 12 h hour without a leading zero', () => {
    expect(completeParts({ hour: '07', minute: '3', period: 'pm' }, '12h')).toEqual({ hour: '7', minute: '03', period: 'pm' });
  });

  it('leaves empty or invalid parts alone', () => {
    expect(completeParts({ hour: '', minute: '', period: null }, '24h')).toEqual({ hour: '', minute: '', period: null });
    expect(completeParts({ hour: '25', minute: '', period: null }, '24h')).toEqual({ hour: '25', minute: '', period: null });
  });
});

describe('splitPastedTime', () => {
  it('splits a pasted or filled HH:MM', () => {
    expect(splitPastedTime('20:00')).toEqual({ hour: '20', minute: '00' });
    expect(splitPastedTime('7.30')).toEqual({ hour: '7', minute: '30' });
    expect(splitPastedTime('07:30:00')).toEqual({ hour: '07', minute: '30' });
  });

  it('ignores plain digits', () => {
    expect(splitPastedTime('7')).toBeNull();
    expect(splitPastedTime('20')).toBeNull();
  });
});

describe('Q9.2 nowTimeInCostaRica (the Ahora button)', () => {
  it('is the current minute in Costa Rica (UTC−6), whatever the device zone', () => {
    expect(nowTimeInCostaRica(new Date('2026-12-16T05:59:40Z'))).toBe('23:59');
    expect(nowTimeInCostaRica(new Date('2026-12-16T06:00:00Z'))).toBe('00:00');
    expect(nowTimeInCostaRica(new Date('2026-12-16T13:07:00Z'))).toBe('07:07');
  });
});

describe('Q9.1 wrapIndex (wheels that turn around)', () => {
  it('wraps past either end', () => {
    expect(wrapIndex(-1, 60)).toBe(59);
    expect(wrapIndex(60, 60)).toBe(0);
    expect(wrapIndex(24, 24)).toBe(0);
    expect(wrapIndex(-25, 24)).toBe(23);
    expect(wrapIndex(5, 60)).toBe(5);
  });
});
