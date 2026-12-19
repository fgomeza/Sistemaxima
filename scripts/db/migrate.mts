// Applies supabase/migrations to the current Neon branch (ADR 0003).
//
//   npm run db:migrate                  the branch in .env.local (NEON_BRANCH)
//   npm run db:migrate -- --production  required when that branch is `production`
//
// Does nothing when DB_PROVIDER is not `neon`: Supabase keeps its own `supabase db push`.
// Each file runs in its own transaction and is recorded in app_meta.schema_migrations.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { connect, currentBranch } from './lib/connect.mts';
import { assertBranchAllowed, pendingMigrations, refreshSchemaArgs } from './lib/migrations.mts';
import { neonQuiet } from './lib/neon-cli.mts';
import { toNeon } from './lib/to-neon.mts';

const dir = path.resolve(import.meta.dirname, '../../supabase/migrations');

async function main() {
  if (process.env.DB_PROVIDER !== 'neon') {
    console.log(`db:migrate: DB_PROVIDER is "${process.env.DB_PROVIDER ?? ''}", not neon: nothing to do.`);
    return;
  }
  const branch = currentBranch();
  assertBranchAllowed('migrate', branch, { production: process.argv.includes('--production') });

  const db = await connect();
  try {
    // The Data API creates these roles; every migration grants to them.
    const { rows: roles } = await db.query(
      "select count(*)::int as n from pg_roles where rolname in ('authenticated', 'anonymous')",
    );
    if (roles[0].n !== 2) {
      throw new Error(`Branch ${branch} has no Data API roles: create its Data API first (npm run db:branch -- data-api <name>).`);
    }
    await db.query(`
      create schema if not exists extensions;
      create schema if not exists app_meta;
      create table if not exists app_meta.schema_migrations (
        version text primary key,
        applied_at timestamptz not null default now()
      );
      revoke all on schema app_meta from public;
    `);
    const { rows } = await db.query('select version from app_meta.schema_migrations');
    const files = readdirSync(dir).filter((f) => f.endsWith('.sql'));
    const pending = pendingMigrations(files, rows.map((r) => r.version as string));
    if (!pending.length) console.log(`db:migrate: ${branch} is up to date (${files.length} migrations).`);
    for (const file of pending) {
      const sql = toNeon(readFileSync(path.join(dir, file), 'utf8'));
      await db.query('begin');
      try {
        await db.query('set local search_path = public, extensions');
        await db.query(sql);
        await db.query('insert into app_meta.schema_migrations (version) values ($1)', [file]);
        await db.query('commit');
        console.log(`db:migrate: ${branch} ← ${file}`);
      } catch (error) {
        await db.query('rollback');
        throw new Error(`${file}: ${(error as Error).message}`);
      }
    }
  } finally {
    await db.end();
  }
  // Every run, even when up to date, in case an earlier refresh failed: a stale Data API cache
  // answered as if the user had no identity on some requests (phase 3).
  neonQuiet(refreshSchemaArgs(branch));
  console.log(`db:migrate: ${branch} Data API schema cache refreshed.`);
}

main().catch((error: Error) => {
  console.error(`db:migrate failed: ${error.message}`);
  process.exit(1);
});
