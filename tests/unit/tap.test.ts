import { describe, expect, it } from 'vitest';
import { parseTap } from '../../scripts/db/lib/tap.mts';

// npm run db:test runs supabase/tests/*.sql on a throwaway Neon branch and reads pgTAP's output
// itself (there is no pg_prove there): a file passes only if every planned test ran and passed.
describe('parseTap (db:test on Neon branches)', () => {
  it('passes when every planned test is ok', () => {
    expect(parseTap(['1..2', 'ok 1 - founder sees people', 'ok 2 - worker sees nothing'])).toEqual({
      planned: 2,
      passed: 2,
      failures: [],
    });
  });

  it('reports a failing test with its diagnostics', () => {
    const result = parseTap([
      '1..2',
      'ok 1 - founder sees people',
      'not ok 2 - worker sees no people\n# Failed test 2: "worker sees no people"\n#     have: 5 rows',
    ]);
    expect(result.passed).toBe(1);
    expect(result.failures).toEqual(['not ok 2 - worker sees no people\n# Failed test 2: "worker sees no people"\n#     have: 5 rows']);
  });

  it('fails when fewer tests ran than planned', () => {
    expect(parseTap(['1..3', 'ok 1 - a', 'ok 2 - b']).failures).toEqual(['planned 3 tests but 2 ran']);
  });

  it('fails when there is no plan at all', () => {
    expect(parseTap(['ok 1 - a']).failures).toEqual(['no plan: the file did not call plan()']);
  });

  it('reports a file that stopped on an SQL error (Bail out!)', () => {
    expect(parseTap(['1..2', 'ok 1 - a', 'Bail out! permission denied for table user']).failures).toEqual([
      'Bail out! permission denied for table user',
      'planned 2 tests but 1 ran',
    ]);
  });

  it('ignores the diagnostics finish() prints', () => {
    expect(parseTap(['1..1', 'ok 1 - a', '# all good']).failures).toEqual([]);
  });
});
