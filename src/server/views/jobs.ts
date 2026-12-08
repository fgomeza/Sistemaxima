import 'server-only';
import { addDays, todayInCostaRica } from '@/domain/dates';
import type { JobView } from '@/lib/job-views';
import { getJob, listClients, listCrew, listPeople, listTimeEntries, listJobs } from '../queries/core';
import { getJobLabor } from '../queries/payroll';


// S-014
export async function getJobsView(view: JobView) {
  const today = todayInCostaRica();
  const jobs =
    view === 'proximos'
      ? await listJobs({ from: today })
      : view === 'pasados'
        ? await listJobs({ from: addDays(today, -60), to: addDays(today, -1) })
        : await listJobs();
  return { jobs };
}

export async function getNewJobView() {
  return { clients: await listClients({ activeOnly: true }) };
}

export async function getJobDetailView(id: string) {
  const job = await getJob(id);
  if (!job) return null;
  const [clients, crew, people, entries, labor] = await Promise.all([
    listClients(),
    listCrew(id),
    listPeople({ activeOnly: true }),
    listTimeEntries({ jobId: id }),
    getJobLabor(id),
  ]);
  return { job, clients, crew, people, entries, labor };
}

export type JobsView = Awaited<ReturnType<typeof getJobsView>>;
export type NewJobView = Awaited<ReturnType<typeof getNewJobView>>;
export type JobDetailView = NonNullable<Awaited<ReturnType<typeof getJobDetailView>>>;
