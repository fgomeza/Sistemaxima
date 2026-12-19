import 'server-only';
import { dbProvider } from '../provider';
import { neonServerClient } from './neon';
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
      // @neon/postgrest-js 0.3 is built on @supabase/postgrest-js 2.79, older than supabase-js's copy:
      // the query methods the app uses are the same, only newer internals differ in the types.
      return (await neonServerClient()) as unknown as DataClient;
  }
}
