'use client';
import { X } from 'lucide-react';
import { useActionState, useTransition } from 'react';
import { Card, CardTitle, EmptyState } from '@/components/ui/card';
import { Select } from '@/components/ui/form';
import { FormMessage, SubmitButton } from '@/components/ui/form-status';
import { addCrewMember, removeCrewMember, toggleOnClientList } from '@/server/actions/jobs';

interface CrewRow {
  id: string;
  on_client_list: boolean;
  person: { id: string; full_name: string; short_name: string | null } | null;
}

export function CrewPanel({ jobId, crew, people }: { jobId: string; crew: CrewRow[]; people: { id: string; full_name: string }[] }) {
  const [state, action] = useActionState(addCrewMember, { status: 'idle' });
  const [pending, start] = useTransition();
  const inCrew = new Set(crew.map((c) => c.person?.id));
  const available = people.filter((p) => !inCrew.has(p.id));
  return (
    <Card>
      <CardTitle>Cuadrilla</CardTitle>
      {crew.length === 0 ? (
        <EmptyState>Sin cuadrilla asignada.</EmptyState>
      ) : (
        <ul className="mb-4 divide-y divide-slate-100">
          {crew.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3 py-2">
              <span className="font-medium">{c.person?.full_name}</span>
              <span className="flex items-center gap-3">
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    className="size-5 accent-brand-600"
                    checked={c.on_client_list}
                    disabled={pending}
                    onChange={(e) => start(() => toggleOnClientList(jobId, c.id, e.target.checked))}
                  />
                  En la lista del cliente
                </label>
                <button
                  type="button"
                  className="rounded p-2 text-slate-500 hover:bg-slate-100"
                  aria-label={`Quitar a ${c.person?.full_name}`}
                  disabled={pending}
                  onClick={() => start(() => removeCrewMember(jobId, c.id))}
                >
                  <X className="size-4" aria-hidden />
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
      {available.length > 0 && (
        <form action={action} className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="job_id" value={jobId} />
          <label htmlFor="crew-person" className="sr-only">Persona</label>
          <Select id="crew-person" name="person_id" defaultValue="" required className="w-auto min-w-48 flex-1">
            <option value="" disabled>
              Agregar persona…
            </option>
            {available.map((p) => (
              <option key={p.id} value={p.id}>
                {p.full_name}
              </option>
            ))}
          </Select>
          <SubmitButton variant="secondary">Agregar</SubmitButton>
          <FormMessage state={state} />
        </form>
      )}
    </Card>
  );
}
