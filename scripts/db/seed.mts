// Loads the fictitious seed into the current Neon branch (ADR 0003): supabase/seed/data.sql, then
// the logins in supabase/seed/logins.json, created through Neon Auth and linked to people by email.
//
//   npm run db:seed                  the branch in .env.local (NEON_BRANCH); never production
//   npm run db:seed -- --if-empty    skip a branch that already has the seed (copied from dev)
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { connect, currentBranch } from './lib/connect.mts';
import { assertBranchAllowed } from './lib/migrations.mts';
import { neonQuiet } from './lib/neon-cli.mts';
import { toNeon } from './lib/to-neon.mts';

const seedDir = path.resolve(import.meta.dirname, '../../supabase/seed');
interface Login {
  email: string;
  name: string;
  role: 'founder' | 'worker';
}

async function main() {
  const branch = currentBranch();
  assertBranchAllowed('seed', branch, { production: false });
  const db = await connect();
  try {
    const { rows } = await db.query('select count(*)::int as n from public.people');
    if (rows[0].n > 0 && process.argv.includes('--if-empty')) {
      console.log(`db:seed: ${branch} already has data (copied from its parent): nothing to do.`);
      return;
    }
    if (rows[0].n > 0) throw new Error(`${branch} already has people: the seed only goes into an empty branch.`);

    await db.query('begin');
    try {
      await db.query('set local search_path = public, extensions');
      await db.query(toNeon(readFileSync(path.join(seedDir, 'data.sql'), 'utf8')));
      await db.query('commit');
    } catch (error) {
      await db.query('rollback');
      throw error;
    }
    console.log(`db:seed: ${branch} ← seed/data.sql`);

    const logins = JSON.parse(readFileSync(path.join(seedDir, 'logins.json'), 'utf8')) as Login[];
    for (const login of logins) {
      // A branch inherits its parent's logins: reuse one that already exists.
      const find = () => db.query('select id from neon_auth."user" where lower(email) = lower($1)', [login.email]);
      let found = await find();
      if (!found.rows.length) {
        neonQuiet(['neon-auth', 'user', 'create', '--branch', branch, '--email', login.email, '--name', login.name]);
        found = await find();
      }
      const id = found.rows[0]?.id as string | undefined;
      if (!id) throw new Error(`Could not create the login ${login.email}.`);
      await db.query(
        `insert into public.user_roles (auth_user_id, role) values ($1, $2)
         on conflict (auth_user_id) do update set role = excluded.role`,
        [id, login.role],
      );
      await db.query('update public.people set auth_user_id = $1 where lower(email) = lower($2)', [id, login.email]);
    }
    console.log(`db:seed: ${branch} ← ${logins.length} logins from seed/logins.json`);
  } finally {
    await db.end();
  }
}

main().catch((error: Error) => {
  console.error(`db:seed failed: ${error.message}`);
  process.exit(1);
});
