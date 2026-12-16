'use client';
import { Pencil, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { FormMessage } from '@/components/ui/form-status';
import type { Holiday } from '@/domain/payroll/pay';
import type { PayrollPolicy } from '@/domain/payroll/policy';
import { useAction } from '@/hooks/use-form-action';
import { formatTimeRange } from '@/lib/format';
import { deleteTimeEntry } from '@/server/actions/time-entries';
import { ShiftPreview } from './shift-preview';
import { useTimeFormat } from '@/hooks/use-time-format';

interface Entry {
  id: string;
  work_date: string;
  start_time: string | null;
  end_time: string | null;
  break_minutes: number;
  hours: number | null;
  is_make_up: boolean;
  person: { full_name: string; short_name: string | null } | null;
  job: { id: string; title: string } | null;
}

export function EntryList({ entries, policy, holidays }: { entries: Entry[]; policy: PayrollPolicy; holidays: Holiday[] }) {
  const timeFormat = useTimeFormat();
  const { pending, state, run } = useAction();
  return (
    <>
    {state.status === 'error' && <FormMessage state={state} />}
    <ul className="divide-y divide-slate-100">
      {entries.map((e) => (
        <li key={e.id} className="flex items-start justify-between gap-3 py-3">
          <div className="space-y-1">
            <p className="font-medium">
              {e.person?.full_name}
              <span className="ml-2 font-normal text-slate-600">
                {e.start_time ? formatTimeRange(e.start_time, e.end_time, timeFormat) : `${e.hours} h sin horario`}
                {e.break_minutes > 0 && ` · descanso ${e.break_minutes} min`}
              </span>
            </p>
            <p className="text-sm text-slate-600">
              {e.job ? e.job.title : 'Sin trabajo'}
              {e.is_make_up && ' · reposición'}
            </p>
            <ShiftPreview
              input={{ workDate: e.work_date, startTime: e.start_time, endTime: e.end_time, breakMinutes: e.break_minutes, hours: e.hours === null ? null : Number(e.hours) }}
              policy={policy}
              holidays={holidays}
            />
          </div>
          <div className="flex shrink-0 gap-1">
            <Link href={`/horas/${e.id}`} className="rounded p-2 text-slate-500 hover:bg-slate-100" aria-label="Editar turno">
              <Pencil className="size-4" aria-hidden />
            </Link>
            <button
              type="button"
              className="rounded p-2 text-red-600 hover:bg-red-50"
              aria-label="Borrar turno"
              disabled={pending}
              onClick={() => {
                if (confirm('¿Borrar este turno?')) run(() => deleteTimeEntry(e.id));
              }}
            >
              <Trash2 className="size-4" aria-hidden />
            </button>
          </div>
        </li>
      ))}
    </ul>
    </>
  );
}
