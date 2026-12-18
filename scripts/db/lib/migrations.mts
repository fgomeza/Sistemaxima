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

export type BranchAction = 'migrate' | 'seed' | 'delete';

/**
 * Guards every script that touches a Neon branch. `production` holds real data: migrating it needs
 * --production (the Netlify production build passes it), and fictitious seed data or deletion never
 * go there. Only throwaway branches can be deleted by script.
 */
export function assertBranchAllowed(action: BranchAction, branch: string, opts: { production: boolean }): void {
  if (!branch) throw new Error('Unknown Neon branch: set NEON_BRANCH (neon env pull writes it).');
  if (branch === 'production') {
    if (action !== 'migrate') throw new Error(`Refusing to ${action} the production branch: it holds real data.`);
    if (!opts.production) throw new Error('Migrating the production branch needs --production.');
  }
  if (action === 'delete' && branch === 'dev') throw new Error('Refusing to delete the dev branch.');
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
