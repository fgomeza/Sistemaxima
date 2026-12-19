import 'server-only';
import { NeonPostgrestClient } from '@neon/postgrest-js';
import { cookies } from 'next/headers';
import { DATA_TOKEN_COOKIE, neonEnv } from '../auth/neon-env';
import { neonAuthServer } from '../auth/neon-server';
import type { Database } from '../database.types';

/** Seconds of life a cached token must still have to be reused. */
const MARGIN = 60;

function payload(token: string): { sub?: unknown; exp?: unknown } | null {
  try {
    return JSON.parse(Buffer.from(token.split('.')[1] ?? '', 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

/** Seconds the token can still be reused by this user; 0 when it belongs to someone else or is ending. */
function usableFor(token: string, userId: string): number {
  const claims = payload(token);
  if (!claims || claims.sub !== userId || typeof claims.exp !== 'number') return 0;
  return Math.max(0, claims.exp - Math.floor(Date.now() / 1000) - MARGIN);
}

/**
 * The signed-in user's Neon Auth JWT (15 minutes). Neon Auth rate-limits /token per caller, and every
 * request comes from this server, so the token is kept in an httpOnly cookie and reused while it
 * belongs to the same user and has more than a minute left. The Data API verifies its signature.
 */
async function dataToken(): Promise<string> {
  const { data: session } = await neonAuthServer().getSession();
  const userId = session?.user?.id;
  if (!userId) throw new Error('No Neon Auth session for this request.');

  const store = await cookies();
  const cached = store.get(DATA_TOKEN_COOKIE)?.value;
  if (cached && usableFor(cached, userId) > 0) return cached;

  const { data, error } = await neonAuthServer().token();
  if (error || !data?.token) throw new Error(`No Neon Auth token for this request: ${error?.message ?? 'no session'}`);
  const maxAge = usableFor(data.token, userId);
  if (maxAge > 0) {
    store.set(DATA_TOKEN_COOKIE, data.token, { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge });
  }
  return data.token;
}

/**
 * Data API client with the signed-in user's JWT: every query runs as `authenticated` with
 * auth.uid() set, so RLS decides every row. Without a token it throws rather than querying as the
 * anonymous role.
 */
export async function neonServerClient() {
  const token = await dataToken();
  return new NeonPostgrestClient<Database>({
    dataApiUrl: neonEnv('NEON_DATA_API_URL'),
    options: { global: { fetch: (input, init) => fetch(input, init), headers: { Authorization: `Bearer ${token}` } } },
  });
}
