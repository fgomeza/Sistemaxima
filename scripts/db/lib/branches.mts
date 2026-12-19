import { execFileSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { assertBranchAllowed, type BranchInfo } from './migrations.mts';
import { neon, neonQuiet } from './neon-cli.mts';

const root = path.resolve(import.meta.dirname, '../../..');
const bin = path.join(root, 'node_modules/.bin/neon');
export const envFile = (name: string) => path.join(root, `.env.branch-${name}`);

/**
 * Data API with the settings found in the phase 0 spike: Neon Auth JWTs, only `public` exposed,
 * extensions on the search path, 1000 rows max, and no default grants (each migration grants its
 * own tables, AGENTS.md).
 */
export function createDataApi(branch: string): string {
  const res = neon<{ url: string }>([
    'data-api', 'create', '--branch', branch,
    '--auth-provider', 'neon_auth',
    '--add-default-grants=false',
    '--db-schemas', 'public',
    '--db-extra-search-path', 'public,extensions',
    '--db-max-rows', '1000',
  ]);
  return res.url;
}

function connectionString(branch: string, pooled: boolean): string {
  return execFileSync(bin, ['connection-string', branch, `--pooled=${pooled}`, '--ssl', 'verify-full'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

export function branchInfo(name: string): BranchInfo {
  return neon<BranchInfo>(['branches', 'get', name]);
}

export function branchExists(name: string): boolean {
  return neon<BranchInfo[]>(['branches', 'list']).some((b) => b.name === name);
}

/** The branch's Data API URL, creating the Data API (with the app's settings) if it has none. */
function dataApiUrl(branch: string): string {
  try {
    const found = neon<{ url?: string }>(['data-api', 'get', '--branch', branch]);
    if (found?.url) return found.url;
  } catch {
    // "data api not found": create it below.
  }
  return createDataApi(branch);
}

/**
 * The variables of an existing branch, creating its Data API if it has none. They hold
 * credentials, so callers never print them.
 */
export function branchVars(name: string): Record<string, string> {
  const id = branchInfo(name).id;
  const api = dataApiUrl(name);
  const auth = neon<{ base_url: string; jwks_url: string }>(['neon-auth', 'status', '--branch', name]);
  return {
    NEON_BRANCH: name,
    NEON_BRANCH_ID: id,
    DATABASE_URL: connectionString(name, true),
    DATABASE_URL_UNPOOLED: connectionString(name, false),
    NEON_AUTH_BASE_URL: auth.base_url,
    NEON_AUTH_JWKS_URL: auth.jwks_url,
    NEON_DATA_API_URL: api,
  };
}

/** Writes the variables of an existing branch to .env.branch-<name> (git-ignored by .env*) and returns them. */
export function writeBranchEnv(name: string): Record<string, string> {
  const vars = branchVars(name);
  writeFileSync(envFile(name), Object.entries(vars).map(([k, v]) => `${k}=${v}`).join('\n') + '\n', { mode: 0o600 });
  return vars;
}

/**
 * New branch with its Data API, expiring after `hours` (a safety net if delete never runs), or
 * never when `hours` is 0 (dev). Its variables go to .env.branch-<name> and are returned.
 */
export function createBranch(name: string, opts: { parent: string; hours: number }): Record<string, string> {
  const args = ['branches', 'create', '--name', name, '--parent', opts.parent, '--no-secrets'];
  let expiry = 'never expires';
  if (opts.hours > 0) {
    const expires = new Date(Date.now() + opts.hours * 3_600_000).toISOString().replace(/\.\d+Z$/, 'Z');
    args.push('--expires-at', expires);
    expiry = `expires ${expires}`;
  }
  neon(args);
  const vars = writeBranchEnv(name);
  console.log(`branch: created ${name} from ${opts.parent}, ${expiry}. Variables in .env.branch-${name}`);
  return vars;
}

/** Deletes a throwaway branch and its env file. Refuses production and dev. */
export function deleteBranch(name: string): void {
  assertBranchAllowed('delete', name, { production: false });
  neonQuiet(['branches', 'delete', name]);
  rmSync(envFile(name), { force: true });
  console.log(`branch: deleted ${name}`);
}

/**
 * The parent of a test branch: dev (fictitious data). Before dev exists (phase 5 creates it),
 * only an explicit --parent works, so a test branch never copies real data by default.
 */
export function testParent(argv: string[]): string {
  const i = argv.indexOf('--parent');
  if (i !== -1) return argv[i + 1];
  if (!branchExists('dev')) {
    throw new Error('There is no dev branch yet. Pass --parent <branch> with a branch that holds no real data.');
  }
  return 'dev';
}
