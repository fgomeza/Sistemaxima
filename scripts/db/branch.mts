// Neon branches for development and tests (ADR 0003).
//
//   node scripts/db/branch.mts create <name> [--parent dev] [--hours 24]
//       New branch with its Data API, expiring after --hours (a safety net if delete never runs).
//       Writes its variables to .env.branch-<name> (git-ignored by .env*).
//   node scripts/db/branch.mts data-api <name>
//       Creates the Data API on an existing branch (dev, production) with the app's settings.
//   node scripts/db/branch.mts delete <name>
//       Deletes a throwaway branch and its env file. Refuses production and dev.
import { execFileSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { assertBranchAllowed } from './lib/migrations.mts';
import { neon, neonQuiet } from './lib/neon-cli.mts';

const root = path.resolve(import.meta.dirname, '../..');
const bin = path.join(root, 'node_modules/.bin/neon');
const envFile = (name: string) => path.join(root, `.env.branch-${name}`);

function arg(flag: string, fallback: string): string {
  const i = process.argv.indexOf(flag);
  return i === -1 ? fallback : process.argv[i + 1];
}

/**
 * Data API with the settings found in the phase 0 spike: Neon Auth JWTs, only `public` exposed,
 * extensions on the search path, 1000 rows max, and no default grants (each migration grants its
 * own tables, AGENTS.md).
 */
function createDataApi(branch: string): string {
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

function create(name: string) {
  const parent = arg('--parent', 'dev');
  const hours = Number(arg('--hours', '24'));
  const expires = new Date(Date.now() + hours * 3_600_000).toISOString().replace(/\.\d+Z$/, 'Z');
  const created = neon<{ branch: { id: string } }>([
    'branches', 'create', '--name', name, '--parent', parent, '--expires-at', expires, '--no-secrets',
  ]);
  const dataApiUrl = createDataApi(name);
  const auth = neon<{ base_url: string; jwks_url: string }>(['neon-auth', 'status', '--branch', name]);
  const vars = {
    NEON_BRANCH: name,
    NEON_BRANCH_ID: created.branch.id,
    DATABASE_URL: connectionString(name, true),
    DATABASE_URL_UNPOOLED: connectionString(name, false),
    NEON_AUTH_BASE_URL: auth.base_url,
    NEON_AUTH_JWKS_URL: auth.jwks_url,
    NEON_DATA_API_URL: dataApiUrl,
  };
  writeFileSync(envFile(name), Object.entries(vars).map(([k, v]) => `${k}=${v}`).join('\n') + '\n', { mode: 0o600 });
  console.log(`branch: created ${name} from ${parent}, expires ${expires}. Variables in .env.branch-${name}`);
}

function remove(name: string) {
  assertBranchAllowed('delete', name, { production: false });
  neonQuiet(['branches', 'delete', name]);
  rmSync(envFile(name), { force: true });
  console.log(`branch: deleted ${name}`);
}

const [command, name] = process.argv.slice(2);
try {
  if (!name) throw new Error('Usage: branch.mts create|data-api|delete <name>');
  if (command === 'create') create(name);
  else if (command === 'data-api') console.log(`branch: Data API for ${name} at ${createDataApi(name)}`);
  else if (command === 'delete') remove(name);
  else throw new Error(`Unknown command "${command}"`);
} catch (error) {
  console.error(`branch failed: ${(error as Error).message}`);
  process.exit(1);
}
