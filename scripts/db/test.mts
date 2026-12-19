// pgTAP on a throwaway Neon branch (ADR 0003): creates a branch, migrates it, seeds it if it is
// empty, runs every supabase/tests/*.sql through toNeon, and deletes the branch.
//
//   npm run db:test                         branch from dev
//   npm run db:test -- --parent production  only while production holds no real data (before dev exists)
//   npm run db:test -- --keep               keep the branch to look at it (it still expires in 2 h)
//
// Each test file runs in its own transaction and rolls back. On Supabase: npm run db:test:supabase.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { deleteBranch } from './lib/branches.mts';
import { connect } from './lib/connect.mts';
import { parseTap } from './lib/tap.mts';
import { prepareTestBranch } from './lib/test-branch.mts';
import { toNeon } from './lib/to-neon.mts';

const root = path.resolve(import.meta.dirname, '../..');
const testsDir = path.join(root, 'supabase/tests');

/**
 * Runs one pgTAP file and returns its TAP lines. pg sends the file as one query, so an SQL error
 * loses the lines before it: the error itself is the result.
 */
async function runFile(file: string): Promise<string[]> {
  const db = await connect();
  try {
    await db.query('set search_path = public, extensions');
    const results = [await db.query(toNeon(readFileSync(path.join(testsDir, file), 'utf8')))].flat();
    return results.flatMap((r) => (r.fields?.length === 1 ? r.rows.map((row) => String(Object.values(row)[0])) : []));
  } catch (error) {
    await db.query('rollback').catch(() => {});
    return [`Bail out! ${(error as Error).message}`];
  } finally {
    await db.end();
  }
}

async function main() {
  const { name, vars } = prepareTestBranch('test', process.argv);
  let failed = 0;
  try {
    Object.assign(process.env, vars, { DB_PROVIDER: 'neon' });
    // pgTAP lives in `extensions`. Supabase opens that schema to the API roles; Neon does not, and
    // the tests call pgTAP after switching to them. Only on this throwaway branch.
    const db = await connect();
    await db.query('grant usage on schema extensions to authenticated, anonymous').finally(() => db.end());
    for (const file of readdirSync(testsDir).filter((f) => f.endsWith('.test.sql')).sort()) {
      const result = parseTap(await runFile(file));
      failed += result.failures.length;
      console.log(`${result.failures.length ? '✗' : '✓'} ${file}: ${result.passed}/${result.planned}`);
      for (const failure of result.failures) console.log(`  ${failure.replaceAll('\n', '\n  ')}`);
    }
  } finally {
    if (process.argv.includes('--keep')) console.log(`db:test: kept ${name} (.env.branch-${name}); it expires in 2 h.`);
    else deleteBranch(name);
  }
  if (failed) throw new Error(`${failed} pgTAP failure(s).`);
  console.log('db:test: all pgTAP files passed.');
}

main().catch((error: Error) => {
  console.error(`db:test failed: ${error.message}`);
  process.exit(1);
});
