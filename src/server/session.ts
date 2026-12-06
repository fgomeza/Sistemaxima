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

/** The signed-in user and whether they are a founder, once per request. */
export const getSession = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  const { data: isFounder } = await supabase.rpc('is_founder');
  return { user: data.user, isFounder: isFounder === true, supabase };
});

/** Founders only (Q1.5): anyone else is sent to /login or /sin-acceso. */
export const requireFounder = cache(async (): Promise<FounderSession> => {
  const session = await getSession();
  if (!session) redirect('/login');
  if (!session.isFounder) redirect('/sin-acceso');
  const { data: person } = await session.supabase
    .from('people')
    .select('id, full_name, short_name')
    .eq('auth_user_id', session.user.id)
    .maybeSingle();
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
