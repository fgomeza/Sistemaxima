/**
 * Which migration files still have to run, given the ones a database already has (ADR 0003).
 * Files are named `<timestamp>_<name>.sql`, so name order is time order.
 */
export function pendingMigrations(files: string[], applied: string[]): string[] {
  const all = [...files].sort();
  const done = new Set(applied);

  const missing = applied.filter((name) => !all.includes(name));
  if (missing.length) {
    throw new Error(
      `Applied migrations are missing from supabase/migrations: ${missing.join(', ')}. ` +
        'Never rename or delete a migration that has run; add a new one instead.',
    );
  }

  const pending = all.filter((name) => !done.has(name));
  const newestApplied = [...applied].sort().at(-1);
  const outOfOrder = newestApplied ? pending.filter((name) => name < newestApplied) : [];
  if (outOfOrder.length) {
    throw new Error(
      `Pending migrations are older than ${newestApplied}, which already ran: ${outOfOrder.join(', ')}. ` +
        'Rename them with a newer timestamp.',
    );
  }
  return pending;
}

export type BranchAction = 'migrate' | 'founder' | 'seed' | 'delete' | 'copy';

/**
 * Guards every script that touches a Neon branch. `production` holds real data: migrating it or
 * granting a founder role there needs --production (the Netlify production build and
 * scripts/setup-neon.sh pass it), and fictitious seed data or deletion never go there. Only throwaway branches can be deleted by script.
 * The real data copied from Supabase (phase 6) goes into production (with --production) or a
 * throwaway rehearsal branch, never into dev: dev and every preview must hold only fictitious data.
 */
export function assertBranchAllowed(action: BranchAction, branch: string, opts: { production: boolean }): void {
  if (!branch) throw new Error('Unknown Neon branch: set NEON_BRANCH (neon env pull writes it).');
  if (branch === 'production') {
    if (action !== 'migrate' && action !== 'founder' && action !== 'copy') {
      throw new Error(`Refusing to ${action} the production branch: it holds real data.`);
    }
    if (!opts.production) throw new Error(`Changing the production branch (${action}) needs --production.`);
  }
  if (action === 'delete' && branch === 'dev') throw new Error('Refusing to delete the dev branch.');
  if (action === 'copy' && branch === 'dev') {
    throw new Error('Refusing to copy real data into the dev branch: it is for fictitious data only.');
  }
}

/**
 * The guard above trusts NEON_BRANCH. This checks that the connection string really points at
 * that branch: Postgres on Neon reports its own branch id (neon.branch_id).
 */
export function assertSameBranch(envBranchId: string, dbBranchId: string): void {
  if (!envBranchId) throw new Error('Unknown Neon branch id: set NEON_BRANCH_ID (neon env pull writes it).');
  if (envBranchId !== dbBranchId) {
    throw new Error(
      `DATABASE_URL points at branch ${dbBranchId}, but NEON_BRANCH_ID says ${envBranchId}. Pull the env again.`,
    );
  }
}

/**
 * Neon CLI arguments to refresh the Data API schema cache after migrating. Neon's Data API does not
 * hear `notify pgrst`; without a refresh it kept serving the state from before the migration and
 * lost the user's identity on some requests (phase 3, ADR 0003).
 */
export function refreshSchemaArgs(branch: string): string[] {
  if (!branch) throw new Error('NEON_BRANCH is empty: say which branch to refresh.');
  return ['data-api', 'refresh-schema', '--branch', branch];
}

/** What `neon branches get` says about a branch (only the fields the guard reads). */
export interface BranchInfo {
  id: string;
  name: string;
  default?: boolean;
  protected?: boolean;
  expires_at?: string;
}

/**
 * Test runs (npm run db:test, npm run test:e2e) write and reset data, so they run only on a branch
 * they created: never the default branch (production, checked by its flag, not only its name),
 * never dev, never a protected branch, and always one that expires on its own if the delete fails.
 */
export function assertThrowawayBranch(branch: BranchInfo): void {
  const refuse = (why: string) => {
    throw new Error(`Refusing to run tests on branch ${branch.name} (${branch.id}): ${why}.`);
  };
  if (branch.default) refuse('it is the default branch');
  if (branch.name === 'production' || branch.name === 'dev') refuse(`it is ${branch.name}`);
  if (branch.protected) refuse('it is protected');
  if (!branch.expires_at) refuse('it never expires, so it is not a throwaway branch');
}
