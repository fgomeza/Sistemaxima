import pg from 'pg';
import { assertSameBranch } from './migrations.mts';

/**
 * Direct (unpooled) connection to the current Neon branch: DDL and multi-statement migrations
 * need a session, not the pooler. Values come from the environment (.env.local via
 * --env-file-if-exists locally, Netlify env in builds).
 */
export async function connect(): Promise<pg.Client> {
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!url) throw new Error('Missing DATABASE_URL_UNPOOLED / DATABASE_URL (neon env pull writes them).');
  // sslmode=require is treated as verify-full by pg today; say so explicitly to keep that behaviour.
  const connectionString = url.replace(/sslmode=require\b/, 'sslmode=verify-full');
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    const { rows } = await client.query("select current_setting('neon.branch_id', true) as id");
    assertSameBranch(process.env.NEON_BRANCH_ID ?? '', rows[0].id ?? '');
  } catch (error) {
    await client.end();
    throw error;
  }
  return client;
}

/** The branch the connection belongs to, from NEON_BRANCH (written by neon env pull). */
export const currentBranch = () => process.env.NEON_BRANCH ?? '';
