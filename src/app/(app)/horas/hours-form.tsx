'use client';
import { Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox, Input, Label, Select } from '@/components/ui/form';
import { FormMessage } from '@/components/ui/form-status';
import { TimeField } from '@/components/ui/time-field';
import type { Holiday } from '@/domain/payroll/pay';
import type { PayrollPolicy } from '@/domain/payroll/policy';
import { useAction } from '@/hooks/use-form-action';
import { saveTimeEntries } from '@/server/actions/time-entries';
import { ShiftPreview } from './shift-preview';

interface JobOption {
  id: string;
  title: string;
  clientName: string;
  startTime: string | null;
  scheduledDate: string;
}

interface Row {
  personId: string;
  start: string;
  end: string;
  breakMinutes: string;
  totalOnly: boolean;
  hours: string;
  makeUp: boolean;
}

function newRow(personId: string, start: string | null): Row {
  return { personId, start: start ?? '', end: '', breakMinutes: '0', totalOnly: false, hours: '', makeUp: false };
}

export function HoursForm({
  date,
  jobs,
  initialJobId,
  crews,
  people,
  policy,
  holidays,
}: {
  date: string;
  jobs: JobOption[];
  initialJobId: string | null;
  crews: Record<string, string[]>;
  people: { id: string; name: string }[];
  policy: PayrollPolicy;
  holidays: Holiday[];
}) {
  const router = useRouter();
  const [jobId, setJobId] = useState<string>(initialJobId ?? '');
  const job = jobs.find((j) => j.id === jobId);
  const [rows, setRows] = useState<Row[]>(() => (crews[initialJobId ?? ''] ?? []).map((p) => newRow(p, job?.startTime ?? null)));
  const { pending, state, setState, run } = useAction();
  const names = new Map(people.map((p) => [p.id, p.name]));
  const available = people.filter((p) => !rows.some((r) => r.personId === p.id));

  function chooseJob(id: string) {
    setJobId(id);
    const j = jobs.find((x) => x.id === id);
    setRows((crews[id] ?? []).map((p) => newRow(p, j?.startTime ?? null)));
    setState({ status: 'idle' });
  }

  function update(i: number, patch: Partial<Row>) {
    setRows((rs) => rs.map((r, k) => (k === i ? { ...r, ...patch } : r)));
  }

  function submit() {
    const payload = {
      work_date: date,
      job_id: jobId || null,
      rows: rows.map((r) => ({
        person_id: r.personId,
        start_time: r.totalOnly ? null : r.start || null,
        end_time: r.totalOnly ? null : r.end || null,
        break_minutes: r.totalOnly ? 0 : Number(r.breakMinutes || 0),
        hours: r.totalOnly ? (r.hours ? Number(r.hours) : null) : null,
        is_make_up: r.makeUp,
        notes: null,
      })),
    };
    // On success the day's shifts refetch (useAction invalidates the queries).
    run(() => saveTimeEntries(payload), () => setRows([]));
  }

  // A <form>, so the browser's validation stops a save while a time is unfinished (Q9.4: AM/PM missing).
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <Card className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="work-date">Fecha en que empezó el turno</Label>
            <Input
              id="work-date"
              type="date"
              value={date}
              onChange={(e) => e.target.value && router.replace(`/horas?fecha=${e.target.value}`)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="job">Trabajo</Label>
            <Select id="job" value={jobId} onChange={(e) => chooseJob(e.target.value)}>
              <option value="">Sin trabajo (limpiar equipo, prospección…)</option>
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title} · {j.clientName}
                  {j.scheduledDate !== date ? ` (${j.scheduledDate})` : ''}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {rows.length === 0 && <p className="text-slate-600">Agrega las personas que trabajaron.</p>}

        <ul className="space-y-3">
          {rows.map((r, i) => (
            <li key={r.personId} className="rounded-lg border border-slate-200 p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-semibold">{names.get(r.personId)}</span>
                <button type="button" onClick={() => setRows((rs) => rs.filter((_, k) => k !== i))} className="rounded p-2 text-slate-500 hover:bg-slate-100" aria-label={`Quitar a ${names.get(r.personId)}`}>
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </div>
              {r.totalOnly ? (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label htmlFor={`hours-${i}`}>Total de horas</Label>
                    <Input id={`hours-${i}`} type="number" inputMode="decimal" min="0.25" max="24" step="0.25" value={r.hours} onChange={(e) => update(i, { hours: e.target.value })} />
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Q9.3: Entrada and Salida share a row; Descanso goes on its own. */}
                  <div className="grid grid-cols-2 gap-3" data-times-row>
                    <div className="space-y-1">
                      <Label htmlFor={`start-${i}`}>Entrada</Label>
                      <TimeField id={`start-${i}`} label="Entrada" value={r.start || null} onChange={(v) => update(i, { start: v ?? '' })} />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={`end-${i}`}>Salida</Label>
                      <TimeField id={`end-${i}`} label="Salida" value={r.end || null} onChange={(v) => update(i, { end: v ?? '' })} />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor={`break-${i}`}>Descanso (min)</Label>
                    <Input id={`break-${i}`} type="number" inputMode="numeric" min="0" max="720" step="5" value={r.breakMinutes} onChange={(e) => update(i, { breakMinutes: e.target.value })} className="w-32" />
                  </div>
                </div>
              )}
              <div className="mt-2">
                <ShiftPreview
                  input={{
                    workDate: date,
                    startTime: r.totalOnly ? null : r.start || null,
                    endTime: r.totalOnly ? null : r.end || null,
                    breakMinutes: Number(r.breakMinutes || 0),
                    hours: r.totalOnly && r.hours ? Number(r.hours) : null,
                  }}
                  policy={policy}
                  holidays={holidays}
                />
              </div>
              <div className="mt-1 flex flex-wrap gap-x-6">
                <Checkbox label="Solo total (sin horario)" checked={r.totalOnly} onChange={(e) => update(i, { totalOnly: e.target.checked })} />
                <Checkbox label="Reposición de ausencia" checked={r.makeUp} onChange={(e) => update(i, { makeUp: e.target.checked })} />
              </div>
            </li>
          ))}
        </ul>

        {available.length > 0 && (
          <div className="flex gap-2">
            <label htmlFor="add-person" className="sr-only">Agregar persona</label>
            <Select
              id="add-person"
              value=""
              onChange={(e) => e.target.value && setRows((rs) => [...rs, newRow(e.target.value, job?.startTime ?? rs[0]?.start ?? null)])}
            >
              <option value="">+ Agregar persona…</option>
              {available.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" size="lg" disabled={pending || rows.length === 0} className="w-full sm:w-auto">
            {pending ? 'Guardando…' : 'Guardar turnos'}
          </Button>
          <FormMessage state={state} />
        </div>
      </Card>
    </form>
  );
}
