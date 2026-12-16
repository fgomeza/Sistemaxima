import 'server-only';
import { addDays, todayInCostaRica } from '@/domain/dates';
import { getTimeFormat, listJobs, listTimeEntries } from '../queries/core';
import { requireFounder } from '../session';

/** Who is signed in, for the app header. */
export async function getSessionView() {
  const { personName, email, userId } = await requireFounder();
  return { personName, email, timeFormat: await getTimeFormat(userId) };
}

/** Configuración → Mis preferencias (Q9.4). */
export async function getPreferencesView() {
  const { userId } = await requireFounder();
  return { timeFormat: await getTimeFormat(userId) };
}

/** Inicio: the next 7 days of jobs and today's shifts. */
export async function getHomeView() {
  const today = todayInCostaRica();
  const [session, upcoming, todayEntries] = await Promise.all([
    requireFounder(),
    listJobs({ from: today, to: addDays(today, 7), status: 'programado' }),
    listTimeEntries({ workDate: today }),
  ]);
  return { personName: session.personName, today, upcoming, todayEntries };
}

export type SessionView = Awaited<ReturnType<typeof getSessionView>>;
export type PreferencesView = Awaited<ReturnType<typeof getPreferencesView>>;
export type HomeView = Awaited<ReturnType<typeof getHomeView>>;
