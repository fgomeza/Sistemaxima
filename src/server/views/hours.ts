import 'server-only';
import { addDays } from '@/domain/dates';
import { getPerson, getTimeEntry, listCrewsForJobs, listJobs, listPeople, listTimeEntries } from '../queries/core';
import { getHolidays, getPolicy } from '../queries/payroll';

// S-014 / S-013: founders record hours from the signed sheet (Q2.1), with start and end (Q2.2).
export async function getHoursView(date: string) {
  // Jobs of the week before the date too: a job can last several days.
  const jobs = (await listJobs({ from: addDays(date, -7), to: addDays(date, 1) })).filter((j) => j.status !== 'cancelado');
  const [people, entries, { policy }, holidays, crews] = await Promise.all([
    listPeople({ activeOnly: true }),
    listTimeEntries({ workDate: date }),
    getPolicy(date),
    getHolidays(date, addDays(date, 1)),
    listCrewsForJobs(jobs.map((j) => j.id)),
  ]);
  return {
    date,
    jobs: jobs.map((j) => ({
      id: j.id,
      title: j.title,
      clientName: j.client?.name ?? '',
      startTime: j.start_time?.slice(0, 5) ?? null,
      scheduledDate: j.scheduled_date,
    })),
    crews,
    people: people.map((p) => ({ id: p.id, name: p.full_name })),
    entries,
    policy,
    holidays,
  };
}

export async function getEntryView(id: string) {
  const entry = await getTimeEntry(id);
  if (!entry) return null;
  const [person, jobs] = await Promise.all([
    getPerson(entry.person_id),
    listJobs({ from: addDays(entry.work_date, -14), to: addDays(entry.work_date, 7) }),
  ]);
  return {
    entry,
    personName: person?.full_name ?? null,
    jobs: jobs.map((j) => ({ id: j.id, label: `${j.title} · ${j.client?.name ?? ''} (${j.scheduled_date})` })),
  };
}

export type HoursView = Awaited<ReturnType<typeof getHoursView>>;
export type EntryView = NonNullable<Awaited<ReturnType<typeof getEntryView>>>;
