// Gives a person founder access on the current Neon branch (ADR 0003): finds or creates their login
// in Neon Auth and saves the founder role. Used by scripts/setup-neon.sh for Fran's own login.
//
//   node scripts/db/grant-founder.mts <email> [--name "Nombre"] [--production]
//
// --production is required on the production branch. A person with the same email, if there is
// one, is linked to the login (AR-004).
import { connect, currentBranch } from './lib/connect.mts';
import { assertBranchAllowed } from './lib/migrations.mts';
import { neonQuiet } from './lib/neon-cli.mts';

async function main() {
  const email = process.argv[2];
  if (!email || !email.includes('@')) throw new Error('Usage: grant-founder.mts <email> [--name "Nombre"] [--production]');
  const i = process.argv.indexOf('--name');
  const name = i === -1 ? email : process.argv[i + 1];
  const branch = currentBranch();
  assertBranchAllowed('founder', branch, { production: process.argv.includes('--production') });

  const db = await connect();
  try {
    const find = () => db.query('select id from neon_auth."user" where lower(email) = lower($1)', [email]);
    let found = await find();
    if (!found.rows.length) {
      neonQuiet(['neon-auth', 'user', 'create', '--branch', branch, '--email', email, '--name', name]);
      found = await find();
    }
    const id = found.rows[0]?.id as string | undefined;
    if (!id) throw new Error(`Could not create the login on ${branch}.`);
    await db.query(
      `insert into public.user_roles (auth_user_id, role) values ($1, 'founder')
       on conflict (auth_user_id) do update set role = excluded.role`,
      [id],
    );
    await db.query('update public.people set auth_user_id = $1 where lower(email) = lower($2)', [id, email]);
    console.log(`grant-founder: ${branch}: the login is a founder.`);
  } finally {
    await db.end();
  }
}

main().catch((error: Error) => {
  console.error(`grant-founder failed: ${error.message}`);
  process.exit(1);
});
