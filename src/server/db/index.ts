import 'server-only';
import { dbProvider, notYetAvailable } from '../provider';
import { supabaseServerClient } from './supabase';

/** The PostgREST query builder the app uses: `from()` and `rpc()`, nothing provider-specific. */
export type DataClient = Pick<Awaited<ReturnType<typeof supabaseServerClient>>, 'from' | 'rpc'>;

/**
 * Query client for the signed-in user (ADR 0003). It carries the user's JWT, so RLS decides every
 * row. Callers go through founderClient() in session.ts, never here directly.
 */
export async function dataClient(): Promise<DataClient> {
  switch (dbProvider()) {
    case 'supabase':
      return supabaseServerClient();
    case 'neon':
      return notYetAvailable('The data client');
  }
}
