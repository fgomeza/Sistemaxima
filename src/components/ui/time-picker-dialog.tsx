'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { wrapIndex, type TimeFormat } from '@/domain/time-of-day';
import { cn } from '@/lib/utils';
import { Button } from './button';

// Q9.1: the list behind the time field's icon button. A window centered on the screen (almost
// full screen on a phone) with an hour and a minute wheel that turn around (23 → 00, 59 → 00).
// In 12 h (Q9.4) the hours are 12, 1…11 and a third wheel, AM/PM, does not turn around.
// The field only changes on Listo, which gives back 24 h 'HH:MM'. A React overlay, not a native <dialog> (jsdom lacks it).

const pad = (n: number) => String(n).padStart(2, '0');
const HOURS = Array.from({ length: 24 }, (_, h) => pad(h));
/** 12 h: index k is hour k of the half day, so 0 shows 12. */
const HOURS_12 = Array.from({ length: 12 }, (_, h) => String(h === 0 ? 12 : h));
const MINUTES = Array.from({ length: 60 }, (_, m) => pad(m));
const PERIODS = ['AM', 'PM'];

/** Each wheel repeats its values so it can keep turning; after a scroll it recentres on the middle copy. */
const COPIES = 7;
const MIDDLE = Math.floor(COPIES / 2);
/** Pause after the last scroll event before the wheel counts as settled. */
const SETTLE_MS = 100;

/**
 * Row height and rows shown (the selected one in the middle). Bigger rows on a phone held upright,
 * where the window covers most of the screen (narrower than Tailwind's sm, 640 px); 3 short rows
 * when the screen is short (a phone on its side, under 520 px tall), so the window still fits.
 */
function wheelSize(): { rowPx: number; rows: number } {
  const matches = (q: string) => typeof window.matchMedia === 'function' && window.matchMedia(q).matches;
  if (matches('(max-height: 519px)')) return { rowPx: 40, rows: 3 };
  if (matches('(max-width: 639px)')) return { rowPx: 56, rows: 5 };
  return { rowPx: 48, rows: 5 };
}

interface WheelProps {
  label: string;
  values: string[];
  index: number;
  onIndex: (index: number) => void;
  rowPx: number;
  rows: number;
  autoFocus?: boolean;
  /** Turns around (hours, minutes); AM/PM does not. */
  loop?: boolean;
}

function Wheel({ label, values, index, onIndex, rowPx, rows, autoFocus, loop = true }: WheelProps) {
  const ref = useRef<HTMLDivElement>(null);
  const settle = useRef<number | undefined>(undefined);
  const n = values.length;
  const id = useId();
  const copies = loop ? COPIES : 1;
  const middle = loop ? MIDDLE : 0;
  const move = (i: number) => (loop ? wrapIndex(i, n) : Math.min(Math.max(i, 0), n - 1));

  // Keep the selected row of the middle copy centered (also after a scroll settles elsewhere).
  useEffect(() => {
    ref.current?.scrollTo?.({ top: (middle * n + index) * rowPx, behavior: 'instant' });
  }, [index, n, rowPx, middle]);

  useEffect(() => {
    if (autoFocus) ref.current?.focus();
    return () => window.clearTimeout(settle.current);
  }, [autoFocus]);

  function onScroll() {
    window.clearTimeout(settle.current);
    settle.current = window.setTimeout(() => {
      const el = ref.current;
      if (!el) return;
      const next = move(Math.round(el.scrollTop / rowPx));
      if (next === index) el.scrollTo?.({ top: (middle * n + index) * rowPx, behavior: 'instant' });
      else onIndex(next);
    }, SETTLE_MS);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    onIndex(move(index + (e.key === 'ArrowDown' ? 1 : -1)));
  }

  const spacer = <div aria-hidden style={{ height: rowPx * Math.floor(rows / 2) }} />;
  return (
    <div
      ref={ref}
      role="listbox"
      aria-label={label}
      aria-activedescendant={`${id}-${index}`}
      tabIndex={0}
      onScroll={onScroll}
      onKeyDown={onKeyDown}
      className="relative w-[4.75rem] snap-y snap-mandatory overflow-y-scroll rounded-lg outline-none [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-brand-600 [&::-webkit-scrollbar]:hidden"
      style={{
        height: rowPx * rows,
        maskImage: 'linear-gradient(transparent, #000 30%, #000 70%, transparent)',
      }}
    >
      {spacer}
      {Array.from({ length: copies }, (_, copy) =>
        values.map((text, k) => {
          const isOption = copy === middle;
          return (
            <div
              key={`${copy}-${k}`}
              id={isOption ? `${id}-${k}` : undefined}
              role={isOption ? 'option' : undefined}
              aria-selected={isOption ? k === index : undefined}
              aria-hidden={isOption ? undefined : true}
              onClick={() => onIndex(k)}
              className={cn(
                'grid cursor-pointer snap-center place-items-center text-[26px] tabular-nums',
                k === index ? 'font-semibold text-slate-900' : 'text-slate-500',
              )}
              style={{ height: rowPx }}
            >
              {text}
            </div>
          );
        }),
      )}
      {spacer}
    </div>
  );
}

interface TimePickerDialogProps {
  /** The field's label, also the window's title. */
  label: string;
  format: TimeFormat;
  /** 'HH:MM' (24 h) where the wheels start. */
  initial: string;
  /** The current time ('HH:MM'), for the Ahora button. */
  nowTime: () => string;
  onDone: (value: string) => void;
  onCancel: () => void;
}

export function TimePickerDialog({ label, format, initial, nowTime, onDone, onCancel }: TimePickerDialogProps) {
  // Always the 24 h hour; in 12 h the wheels show it as hour of the half day + AM/PM.
  const [hour, setHour] = useState(() => Number(initial.slice(0, 2)));
  const [minute, setMinute] = useState(() => Number(initial.slice(3, 5)));
  const [{ rowPx, rows }] = useState(wheelSize);
  const titleId = useId();
  const value = `${pad(hour)}:${pad(minute)}`;
  const twelve = format === '12h';
  const isPm = hour >= 12;
  const shown = twelve ? `${HOURS_12[hour % 12]}:${pad(minute)} ${isPm ? 'PM' : 'AM'}` : value;

  // Esc cancels; the page behind does not scroll while the window is open.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [onCancel]);

  function setNow() {
    const t = nowTime();
    setHour(Number(t.slice(0, 2)));
    setMinute(Number(t.slice(3, 5)));
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-slate-900/55 p-3 sm:p-4"
      onClick={(e) => e.target === e.currentTarget && onCancel()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex max-h-[calc(100dvh-1.5rem)] w-full flex-col justify-between gap-4 overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl max-sm:min-h-[78vh] sm:max-w-[26rem]"
      >
        <div className="flex items-baseline justify-between">
          <h2 id={titleId} className="text-lg font-semibold">
            {label}
          </h2>
          <span className="text-xl font-semibold text-brand-700 tabular-nums" aria-live="polite">
            {shown}
          </span>
        </div>
        <div className="relative flex items-center justify-center gap-1 rounded-xl border border-slate-300 px-2.5 max-sm:flex-1">
          <div className="relative flex gap-1">
            {/* The band behind the selected row. */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-[-0.25rem] top-1/2 -translate-y-1/2 rounded-lg bg-brand-50"
              style={{ height: rowPx }}
            />
            {twelve ? (
              <Wheel
                label="Hora"
                values={HOURS_12}
                index={hour % 12}
                onIndex={(k) => setHour(k + (isPm ? 12 : 0))}
                rowPx={rowPx}
                rows={rows}
                autoFocus
              />
            ) : (
              <Wheel label="Hora" values={HOURS} index={hour} onIndex={setHour} rowPx={rowPx} rows={rows} autoFocus />
            )}
            <span aria-hidden className="relative self-center text-[26px] font-semibold">
              :
            </span>
            <Wheel label="Minutos" values={MINUTES} index={minute} onIndex={setMinute} rowPx={rowPx} rows={rows} />
            {twelve && (
              <Wheel
                label="AM o PM"
                values={PERIODS}
                index={isPm ? 1 : 0}
                onIndex={(k) => setHour((hour % 12) + k * 12)}
                rowPx={rowPx}
                rows={rows}
                loop={false}
              />
            )}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Button type="button" variant="secondary" onClick={setNow}>
            Ahora
          </Button>
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancelar
          </Button>
          <Button type="button" onClick={() => onDone(value)}>
            Listo
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
