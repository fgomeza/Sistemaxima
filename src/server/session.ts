import 'server-only';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { authProvider } from './auth';
import { dataClient } from './db';

export interface FounderSession {
  userId: string;
  email: string | null;
  personId: string | null;
  personName: string | null;
}

/**
 * The signed-in user, whether they are a founder and their person row, once per request.
 * The two lookups run in parallel: every screen waits on this.
 */
export const getSession = cache(async () => {
  const user = await authProvider().getUser();
  if (!user) return null;
  const db = await dataClient();
  const [{ data: isFounder }, { data: person }] = await Promise.all([
    db.rpc('is_founder'),
    db.from('people').select('id, full_name, short_name').eq('auth_user_id', user.id).maybeSingle(),
  ]);
  return { user, isFounder: isFounder === true, person };
});

/** Founders only (Q1.5): anyone else is sent to /login or /sin-acceso. */
export const requireFounder = cache(async (): Promise<FounderSession> => {
  const session = await getSession();
  if (!session) redirect('/login');
  if (!session.isFounder) redirect('/sin-acceso');
  const { person } = session;
  return {
    userId: session.user.id,
    email: session.user.email,
    personId: person?.id ?? null,
    personName: person?.short_name || person?.full_name || null,
  };
});

/** RLS-scoped client for a founder; every query helper goes through here. */
export async function founderClient() {
  await requireFounder();
  return dataClient();
}
