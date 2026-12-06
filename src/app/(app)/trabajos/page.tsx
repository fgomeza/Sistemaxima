import Link from 'next/link';
import { JobList } from '@/components/jobs/job-list';
import { LinkButton } from '@/components/ui/button';
import { EmptyState, PageHeader } from '@/components/ui/card';
import { addDays, todayInCostaRica } from '@/domain/dates';
import { cn } from '@/lib/utils';
import { listJobs } from '@/server/queries/core';

export const metadata = { title: 'Trabajos' };

const VIEWS = {
  proximos: 'Próximos',
  pasados: 'Últimos 60 días',
  todos: 'Todos',
} as const;
type View = keyof typeof VIEWS;

// S-014
export default async function JobsPage({ searchParams }: { searchParams: Promise<{ vista?: string }> }) {
  const { vista } = await searchParams;
  const view: View = vista && vista in VIEWS ? (vista as View) : 'proximos';
  const today = todayInCostaRica();
  const jobs =
    view === 'proximos'
      ? await listJobs({ from: today })
      : view === 'pasados'
        ? await listJobs({ from: addDays(today, -60), to: addDays(today, -1) })
        : await listJobs();
  return (
    <>
      <PageHeader title="Trabajos" description="Cada visita a un cliente es un trabajo." actions={<LinkButton href="/trabajos/nuevo">Nuevo trabajo</LinkButton>} />
      <nav aria-label="Vistas" className="mb-4 flex gap-2 overflow-x-auto">
        {(Object.keys(VIEWS) as View[]).map((v) => (
          <Link
            key={v}
            href={`/trabajos?vista=${v}`}
            aria-current={v === view ? 'page' : undefined}
            className={cn('whitespace-nowrap rounded-full border px-4 py-2 text-sm', v === view ? 'border-brand-600 bg-brand-50 font-semibold text-brand-800' : 'border-slate-300 bg-white')}
          >
            {VIEWS[v]}
          </Link>
        ))}
      </nav>
      <div className="rounded-xl border border-slate-200 bg-white px-3">
        {jobs.length === 0 ? <div className="py-3"><EmptyState>No hay trabajos en esta vista.</EmptyState></div> : <JobList jobs={jobs} />}
      </div>
    </>
  );
}
