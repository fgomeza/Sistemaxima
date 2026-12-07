import 'server-only';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { createClient } from './supabase';

export interface FounderSession {
  userId: string;
  email: string | null;
  personId: string | null;
  personName: string | null;
}

/**
 * The signed-in user, whether they are a founder and their person row, once per request.
 * getClaims verifies the JWT locally (no Auth round trip with asymmetric signing keys), and the
 * two lookups run in parallel: every screen waits on this.
 */
export const getSession = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) return null;
  const userId = claims.sub;
  const [{ data: isFounder }, { data: person }] = await Promise.all([
    supabase.rpc('is_founder'),
    supabase.from('people').select('id, full_name, short_name').eq('auth_user_id', userId).maybeSingle(),
  ]);
  return {
    user: { id: userId, email: typeof claims.email === 'string' ? claims.email : null },
    isFounder: isFounder === true,
    person,
    supabase,
  };
});

/** Founders only (Q1.5): anyone else is sent to /login or /sin-acceso. */
export const requireFounder = cache(async (): Promise<FounderSession> => {
  const session = await getSession();
  if (!session) redirect('/login');
  if (!session.isFounder) redirect('/sin-acceso');
  const { person } = session;
  return {
    userId: session.user.id,
    email: session.user.email ?? null,
    personId: person?.id ?? null,
    personName: person?.short_name || person?.full_name || null,
  };
});

/** RLS-scoped client for a founder; every query helper goes through here. */
export async function founderClient() {
  await requireFounder();
  return createClient();
}
