import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { branchInfo, createBranch, deleteBranch, testParent } from './branches.mts';
import { assertThrowawayBranch } from './migrations.mts';

const root = path.resolve(import.meta.dirname, '../../..');

/**
 * Creates a throwaway branch (2 h expiry), checks it really is one, migrates it and seeds it if it
 * is empty. Returns its name and variables; deletes it again if any step fails.
 */
export function prepareTestBranch(prefix: string, argv: string[]): { name: string; vars: Record<string, string> } {
  const name = `${prefix}-${new Date().toISOString().replace(/\D/g, '').slice(0, 14)}`;
  const vars = createBranch(name, { parent: testParent(argv), hours: 2 });
  try {
    assertThrowawayBranch(branchInfo(name));
    const env = { ...process.env, ...vars, DB_PROVIDER: 'neon' };
    const run = (script: string, ...args: string[]) =>
      execFileSync(process.execPath, [path.join(root, 'scripts/db', script), ...args], { env, stdio: 'inherit' });
    run('migrate.mts');
    run('seed.mts', '--if-empty');
    return { name, vars };
  } catch (error) {
    deleteBranch(name);
    throw error;
  }
}

/**
 * The env for the app and Playwright in npm run test:e2e. The parent env comes from .env.local
 * (production values): every Neon variable is replaced by the test branch's, the cookie secret is
 * new, and there is no Neon API key (the seed already created the logins).
 */
type Env = Record<string, string | undefined>;

export function e2eServerEnv(parent: Env, branch: Record<string, string>, port: number): Env {
  return {
    ...parent,
    ...branch,
    DB_PROVIDER: 'neon',
    NEON_AUTH_COOKIE_SECRET: randomBytes(32).toString('base64'),
    NEON_API_KEY: '',
    NEXT_PUBLIC_SITE_URL: `http://localhost:${port}`,
    E2E_PORT: String(port),
  };
}
