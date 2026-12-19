import pg from 'pg';
import { assertSameBranch } from './migrations.mts';

/**
 * Client settings for the scripts. They run in the Netlify build, where a dropped connection must
 * fail the build instead of hanging it: TCP keep-alive notices a dead peer, and no statement may
 * wait more than 5 minutes (a migration once waited forever while the compute went to sleep).
 */
export function clientConfig(url: string): pg.ClientConfig {
  return {
    // sslmode=require is treated as verify-full by pg today; say so explicitly to keep that behaviour.
    connectionString: url.replace(/sslmode=require\b/, 'sslmode=verify-full'),
    keepAlive: true,
    connectionTimeoutMillis: 30_000,
    query_timeout: 300_000,
  };
}

/**
 * Direct (unpooled) connection to the current Neon branch: DDL and multi-statement migrations
 * need a session, not the pooler. Values come from the environment (.env.local via
 * --env-file-if-exists locally, Netlify env in builds).
 */
export async function connect(): Promise<pg.Client> {
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!url) throw new Error('Missing DATABASE_URL_UNPOOLED / DATABASE_URL (neon env pull writes them).');
  return connectTo(url, process.env.NEON_BRANCH_ID ?? '');
}

/** Connection to a given branch, checking that the URL really belongs to that branch id. */
export async function connectTo(url: string, branchId: string): Promise<pg.Client> {
  const client = new pg.Client(clientConfig(url));
  await client.connect();
  try {
    const { rows } = await client.query("select current_setting('neon.branch_id', true) as id");
    assertSameBranch(branchId, rows[0].id ?? '');
  } catch (error) {
    await client.end();
    throw error;
  }
  return client;
}

/** The branch the connection belongs to, from NEON_BRANCH (written by neon env pull). */
export const currentBranch = () => process.env.NEON_BRANCH ?? '';
