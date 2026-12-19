// Playwright on a throwaway Neon branch (ADR 0003): creates a branch, migrates and seeds it, runs
// the app on port 3124 against it with `next dev`, runs e2e/, and deletes the branch.
//
//   npm run test:e2e                          branch from dev
//   npm run test:e2e -- --parent production   only while production holds no real data
//   npm run test:e2e -- --keep                keep the branch to look at it (it expires in 2 h)
//   npm run test:e2e -- mvp.spec.ts           anything else goes to Playwright
//
// Stop your own `npm run dev` first: Next runs one dev server per folder.
// Signing in uses the real code form; the test then replaces the emailed code with one it knows
// (e2e/sign-in-code.ts), so no inbox is needed.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { deleteBranch } from './lib/branches.mts';
import { e2eServerEnv, prepareTestBranch } from './lib/test-branch.mts';

const root = path.resolve(import.meta.dirname, '../..');
const PORT = 3124;

/** Arguments for Playwright: everything except this script's own flags. */
function playwrightArgs(argv: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--keep') continue;
    if (argv[i] === '--parent') i++;
    else out.push(argv[i]);
  }
  return out;
}

const argv = process.argv.slice(2);
let code = 1;
try {
  const { name, vars } = prepareTestBranch('e2e', argv);
  try {
    const result = spawnSync('npx', ['playwright', 'test', ...playwrightArgs(argv)], {
      cwd: root,
      env: e2eServerEnv(process.env, vars, PORT) as NodeJS.ProcessEnv,
      stdio: 'inherit',
    });
    code = result.status ?? 1;
  } finally {
    if (argv.includes('--keep')) console.log(`test:e2e: kept ${name} (.env.branch-${name}); it expires in 2 h.`);
    else deleteBranch(name);
  }
} catch (error) {
  console.error(`test:e2e failed: ${(error as Error).message}`);
}
process.exit(code);
