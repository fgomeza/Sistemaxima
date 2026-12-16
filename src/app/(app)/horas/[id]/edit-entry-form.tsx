'use client';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Checkbox, Field, Input, Select, Textarea } from '@/components/ui/form';
import { TimeField } from '@/components/ui/time-field';
import { errorsOf, FormMessage, SubmitButton } from '@/components/ui/form-status';
import { useFormAction } from '@/hooks/use-form-action';
import type { Database } from '@/server/database.types';
import { updateTimeEntry } from '@/server/actions/time-entries';

type Entry = Database['public']['Tables']['time_entries']['Row'];

export function EditEntryForm({ entry, jobs }: { entry: Entry; jobs: { id: string; label: string }[] }) {
  const router = useRouter();
  // Back to the day of the (possibly moved) shift.
  const [state, action] = useFormAction(updateTimeEntry, (_, form) => router.push(`/horas?fecha=${String(form.get('work_date') ?? entry.work_date)}`));
  const errors = errorsOf(state);
  return (
    <Card>
      <form action={action} className="grid gap-4 sm:grid-cols-3">
        <input type="hidden" name="id" value={entry.id} />
        <Field label="Fecha en que empezó" name="work_date" errors={errors}>
          {(p) => <Input {...p} type="date" defaultValue={entry.work_date} required />}
        </Field>
        <Field label="Trabajo" name="job_id" errors={errors} className="sm:col-span-2">
          {(p) => (
            <Select {...p} defaultValue={entry.job_id ?? ''}>
              <option value="">Sin trabajo</option>
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Entrada" name="start_time" errors={errors}>
          {(p) => <TimeField {...p} label="Entrada" defaultValue={entry.start_time} />}
        </Field>
        <Field label="Salida" name="end_time" errors={errors}>
          {(p) => <TimeField {...p} label="Salida" defaultValue={entry.end_time} />}
        </Field>
        <Field label="Descanso (min)" name="break_minutes" errors={errors}>
          {(p) => <Input {...p} type="number" min="0" max="720" defaultValue={entry.break_minutes} />}
        </Field>
        <Field label="Total de horas (solo si no hay horario)" name="hours" errors={errors}>
          {(p) => <Input {...p} type="number" min="0.25" max="24" step="0.25" defaultValue={entry.hours ?? ''} />}
        </Field>
        <Checkbox name="is_make_up" label="Reposición de ausencia" defaultChecked={entry.is_make_up} className="sm:col-span-2" />
        <Field label="Notas" name="notes" errors={errors} className="sm:col-span-3">
          {(p) => <Textarea {...p} defaultValue={entry.notes ?? ''} />}
        </Field>
        <div className="flex items-center gap-3 sm:col-span-3">
          <SubmitButton>Guardar</SubmitButton>
          <FormMessage state={state} />
        </div>
      </form>
    </Card>
  );
}
