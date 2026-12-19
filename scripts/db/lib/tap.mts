export interface TapResult {
  planned: number;
  passed: number;
  failures: string[];
}

/**
 * Reads the TAP lines a pgTAP file returns (plan(), ok(), is(), …, finish()). npm run db:test has
 * no pg_prove on Neon, so it checks the output itself: every planned test ran and none failed. A file that
 * stopped on an SQL error comes back as `Bail out! <error>` (the TAP way to abort).
 */
export function parseTap(lines: string[]): TapResult {
  const plan = lines.map((l) => /^1\.\.(\d+)/.exec(l)).find(Boolean);
  const tests = lines.filter((l) => /^(not )?ok \d+/.test(l));
  const bailed = lines.filter((l) => l.startsWith('Bail out!'));
  const failures = [...bailed, ...tests.filter((l) => l.startsWith('not ok'))];
  const passed = tests.length - failures.length + bailed.length;

  if (!plan) {
    return { planned: 0, passed, failures: bailed.length ? failures : ['no plan: the file did not call plan()', ...failures] };
  }
  const planned = Number(plan[1]);
  if (tests.length !== planned) failures.push(`planned ${planned} tests but ${tests.length} ran`);
  return { planned, passed, failures };
}
