'use client';
import { Rows3 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTimeFormat } from '@/hooks/use-time-format';
import {
  completeParts,
  hourIsComplete,
  nowTimeInCostaRica,
  parseTimeParts,
  splitPastedTime,
  toTimeParts,
  type Period,
  type TimeFormat,
  type TimeParts,
} from '@/domain/time-of-day';
import { cn } from '@/lib/utils';
import { Button } from './button';
import { Input } from './form';
import { TimePickerDialog } from './time-picker-dialog';

// Q9.1–Q9.3: the app's one time picker (docs/selector-de-hora-plan.md). Two boxes, hour and
// minutes, at the normal field height; under them "Ahora" (as wide as the two boxes) and the list
// button (as wide as the AM/PM column, which stays empty in 24 h, so both formats measure the same).
// Q9.4: 12 or 24 h is the signed-in user's preference; in 12 h neither AM nor PM is chosen at first.

/** 'a'/'p' typed in a box picks AM/PM (12 h). */
function typedPeriod(text: string): Period | undefined {
  if (/a/i.test(text)) return 'am';
  if (/p/i.test(text)) return 'pm';
  return undefined;
}

/** A pasted '19:30' (or '7:30 PM') → the boxes in the user's format. */
function pastedParts(text: string, parts: TimeParts, format: TimeFormat): TimeParts | null {
  const pasted = splitPastedTime(text);
  if (!pasted) return null;
  const period = typedPeriod(text);
  const h = Number(pasted.hour);
  if (format === '12h' && !period && (h === 0 || h > 12) && h <= 23) {
    return toTimeParts(`${String(h).padStart(2, '0')}:${pasted.minute}`, format);
  }
  return { ...parts, ...pasted, period: format === '12h' ? (period ?? parts.period) : null };
}

export interface TimeFieldProps {
  /** Goes on the hour box, so the field's <label> names the hour. */
  id?: string;
  /** With a name, the field posts 'HH:MM' (or '') in a hidden input, for server-action forms. */
  name?: string;
  /** The visible label: names the minutes box, the buttons and the list window. */
  label: string;
  /** Uncontrolled: the saved value ('HH:MM' or 'HH:MM:SS'). Empty by default (Q9.2). */
  defaultValue?: string | null;
  /** Controlled: the value, and the change ('HH:MM', or null while empty or invalid). */
  value?: string | null;
  onChange?: (value: string | null) => void;
  required?: boolean;
  /** The clock, for tests. */
  now?: () => Date;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
}

export function TimeField({
  id,
  name,
  label,
  defaultValue,
  value,
  onChange,
  required,
  now = () => new Date(),
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
}: TimeFieldProps) {
  const format = useTimeFormat();
  const controlled = value !== undefined;
  const [parts, setParts] = useState<TimeParts>(() => toTimeParts(controlled ? value : defaultValue, format));
  // The last value reported to (or received from) the parent: a different `value` prop means the
  // parent changed it (Horas proposes the job's start time), so the boxes follow.
  const [synced, setSynced] = useState<string | null>(controlled ? value : null);
  if (controlled && value !== synced) {
    setSynced(value);
    setParts(toTimeParts(value, format));
  }
  // The preference can arrive (or change) after the first render: show the same time in the new format.
  const [shownFormat, setShownFormat] = useState(format);
  if (format !== shownFormat) {
    setShownFormat(format);
    const before = parseTimeParts({ ...parts, format: shownFormat });
    setParts(before.ok && before.value ? toTimeParts(before.value, format) : { ...parts, period: null });
  }
  const [open, setOpen] = useState(false);
  // "Elija AM o PM." waits until the field is left or a save is tried, not while still typing.
  const [periodAsked, setPeriodAsked] = useState(false);
  const fieldRef = useRef<HTMLDivElement>(null);
  const hourRef = useRef<HTMLInputElement>(null);
  const minuteRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLButtonElement>(null);

  const parsed = parseTimeParts({ ...parts, format });
  const current = parsed.ok ? parsed.value : null;
  const invalid = parsed.ok ? null : parsed;
  const error = invalid && (invalid.field !== 'period' || periodAsked) ? invalid : null;
  const errorId = id ? `${id}-time-error` : undefined;

  // An error blocks the form's submit (native validation) until it is fixed.
  // A missing AM/PM blocks it on the hour box, even before its message shows.
  useEffect(() => {
    hourRef.current?.setCustomValidity(invalid && invalid.field !== 'minute' ? invalid.error : '');
    minuteRef.current?.setCustomValidity(invalid?.field === 'minute' ? invalid.error : '');
  }, [invalid?.field, invalid?.error]);

  function update(next: TimeParts) {
    setParts(next);
    const result = parseTimeParts({ ...next, format });
    const v = result.ok ? result.value : null;
    if (controlled && v !== synced) {
      setSynced(v);
      onChange?.(v);
    }
  }

  function setTime(time: string) {
    update(toTimeParts(time, format));
  }

  /** The period typed with the digits, in 12 h; otherwise the one already chosen. */
  const periodFrom = (text: string): Period => (format === '12h' ? (typedPeriod(text) ?? parts.period) : null);

  function onHourChange(text: string) {
    const pasted = pastedParts(text, parts, format);
    if (pasted) return update(pasted);
    const digits = text.replace(/\D/g, '').slice(0, 2);
    const typedForward = digits.length > parts.hour.length;
    update({ ...parts, hour: digits, period: periodFrom(text) });
    if (typedForward && hourIsComplete(digits, format)) {
      minuteRef.current?.focus();
      minuteRef.current?.select();
    }
  }

  function onMinuteChange(text: string) {
    const pasted = pastedParts(text, parts, format);
    if (pasted) return update(pasted);
    update({ ...parts, minute: text.replace(/\D/g, '').slice(0, 2), period: periodFrom(text) });
  }

  function setPeriod(period: Period) {
    update({ ...completeParts(parts, format), period });
  }

  /** Leaving the two boxes: 7 → 07, empty minutes → 00. */
  function onBoxBlur(e: React.FocusEvent) {
    if (e.relatedTarget === hourRef.current || e.relatedTarget === minuteRef.current) return;
    update(completeParts(parts, format));
  }

  /** Leaving the whole field (boxes and AM/PM) shows a missing AM/PM. */
  function onFieldBlur(e: React.FocusEvent) {
    if (!fieldRef.current?.contains(e.relatedTarget as Node | null)) setPeriodAsked(true);
  }

  function closeList() {
    setOpen(false);
    listRef.current?.focus();
  }

  const nowTime = () => nowTimeInCostaRica(now());
  const box = 'px-0 text-center font-semibold tabular-nums';
  return (
    <div>
      <div ref={fieldRef} onBlur={onFieldBlur} className="grid w-fit grid-cols-[2.375rem_0.375rem_2.375rem_2rem] items-center gap-x-1 gap-y-1.5">
        <Input
          ref={hourRef}
          id={id}
          inputMode="numeric"
          autoComplete="off"
          placeholder="--"
          value={parts.hour}
          required={required}
          aria-invalid={ariaInvalid || error?.field === 'hour' || undefined}
          aria-describedby={error ? errorId : ariaDescribedBy}
          className={box}
          onChange={(e) => onHourChange(e.target.value)}
          onFocus={(e) => e.target.select()}
          onBlur={onBoxBlur}
          onInvalid={() => setPeriodAsked(true)}
          onKeyDown={(e) => {
            if (e.key === ':' || e.key === '.') {
              e.preventDefault();
              minuteRef.current?.focus();
            }
          }}
        />
        <span aria-hidden className="text-center font-semibold">
          :
        </span>
        <Input
          ref={minuteRef}
          inputMode="numeric"
          autoComplete="off"
          placeholder="--"
          aria-label={`${label}, minutos`}
          value={parts.minute}
          aria-invalid={ariaInvalid || error?.field === 'minute' || undefined}
          aria-describedby={error ? errorId : ariaDescribedBy}
          className={box}
          onChange={(e) => onMinuteChange(e.target.value)}
          onFocus={(e) => e.target.select()}
          onBlur={onBoxBlur}
          onKeyDown={(e) => {
            if (e.key === 'Backspace' && parts.minute === '') {
              e.preventDefault();
              hourRef.current?.focus();
            }
          }}
        />
        {/* AM/PM column: empty in 24 h, so both formats measure the same (Q9.3). */}
        {format === '12h' ? (
          <div
            role="group"
            aria-label={`${label}: AM o PM`}
            className={cn(
              'flex h-11 flex-col overflow-hidden rounded-lg border border-slate-300 bg-white',
              error?.field === 'period' && 'border-red-500 ring-2 ring-red-100',
            )}
          >
            {(['am', 'pm'] as const).map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={parts.period === p}
                aria-describedby={error?.field === 'period' ? errorId : undefined}
                onClick={() => setPeriod(p)}
                className={cn(
                  'h-1/2 text-[11px]! leading-none focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-600',
                  parts.period === p ? 'bg-brand-600 font-semibold text-white' : 'text-slate-700 hover:bg-slate-100',
                )}
              >
                {p === 'am' ? 'AM' : 'PM'}
              </button>
            ))}
          </div>
        ) : (
          <span aria-hidden />
        )}
        <Button
          type="button"
          variant="secondary"
          className="col-span-3 h-9 px-2"
          aria-label={`Ahora, ${label}`}
          onClick={() => setTime(nowTime())}
        >
          Ahora
        </Button>
        <Button
          ref={listRef}
          type="button"
          variant="secondary"
          className="h-9 px-0"
          aria-haspopup="dialog"
          aria-label={`Elegir de una lista: ${label}`}
          title="Elegir de una lista"
          onClick={() => setOpen(true)}
        >
          <Rows3 className="size-4" aria-hidden />
        </Button>
      </div>
      {name && <input type="hidden" name={name} value={current ?? ''} />}
      {error && (
        <p id={errorId} className="mt-1 text-sm text-red-700">
          {error.error}
        </p>
      )}
      {open && (
        <TimePickerDialog
          label={label}
          format={format}
          initial={current ?? nowTime()}
          nowTime={nowTime}
          onDone={(v) => {
            setTime(v);
            closeList();
          }}
          onCancel={closeList}
        />
      )}
    </div>
  );
}
