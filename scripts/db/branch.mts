// Neon branches for development and tests (ADR 0003).
//
//   node scripts/db/branch.mts create <name> [--parent dev] [--hours 24]
//       New branch with its Data API, expiring after --hours (a safety net if delete never runs;
//       --hours 0: never, for dev). Writes its variables to .env.branch-<name> (git-ignored by .env*).
//   node scripts/db/branch.mts env <name>
//       Writes .env.branch-<name> for an existing branch (dev, production), creating its Data API
//       if it has none.
//   node scripts/db/branch.mts data-api <name>
//       Creates the Data API on an existing branch (dev, production) with the app's settings.
//   node scripts/db/branch.mts delete <name>
//       Deletes a throwaway branch and its env file. Refuses production and dev.
import { createBranch, createDataApi, deleteBranch, writeBranchEnv } from './lib/branches.mts';

function arg(flag: string, fallback: string): string {
  const i = process.argv.indexOf(flag);
  return i === -1 ? fallback : process.argv[i + 1];
}

const [command, name] = process.argv.slice(2);
try {
  if (!name) throw new Error('Usage: branch.mts create|env|data-api|delete <name>');
  if (command === 'create') createBranch(name, { parent: arg('--parent', 'dev'), hours: Number(arg('--hours', '24')) });
  else if (command === 'env') {
    writeBranchEnv(name);
    console.log(`branch: variables of ${name} in .env.branch-${name}`);
  } else if (command === 'data-api') console.log(`branch: Data API for ${name} at ${createDataApi(name)}`);
  else if (command === 'delete') deleteBranch(name);
  else throw new Error(`Unknown command "${command}"`);
} catch (error) {
  console.error(`branch failed: ${(error as Error).message}`);
  process.exit(1);
}
