'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { JobList } from '@/components/jobs/job-list';
import { LinkButton } from '@/components/ui/button';
import { EmptyState, PageHeader } from '@/components/ui/card';
import { QueryView } from '@/components/ui/query-view';
import { useView, views } from '@/hooks/queries';
import { JOB_VIEWS, parseJobView, type JobView } from '@/lib/job-views';
import { cn } from '@/lib/utils';

// S-014
export function JobsScreen() {
  const view = parseJobView(useSearchParams().get('vista'));
  const query = useView(views.jobs(view));
  return (
    <>
      <PageHeader title="Trabajos" description="Cada visita a un cliente es un trabajo." actions={<LinkButton href="/trabajos/nuevo">Nuevo trabajo</LinkButton>} />
      <nav aria-label="Vistas" className="mb-4 flex gap-2 overflow-x-auto">
        {(Object.keys(JOB_VIEWS) as JobView[]).map((v) => (
          <Link
            key={v}
            href={`/trabajos?vista=${v}`}
            aria-current={v === view ? 'page' : undefined}
            className={cn('whitespace-nowrap rounded-full border px-4 py-2 text-sm', v === view ? 'border-brand-600 bg-brand-50 font-semibold text-brand-800' : 'border-slate-300 bg-white')}
          >
            {JOB_VIEWS[v]}
          </Link>
        ))}
      </nav>
      <QueryView query={query} header={false}>
        {({ jobs }) => (
          <div className="rounded-xl border border-slate-200 bg-white px-3">
            {jobs.length === 0 ? <div className="py-3"><EmptyState>No hay trabajos en esta vista.</EmptyState></div> : <JobList jobs={jobs} />}
          </div>
        )}
      </QueryView>
    </>
  );
}
