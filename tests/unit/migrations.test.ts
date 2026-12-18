import { describe, expect, it } from 'vitest';
import { assertBranchAllowed, assertSameBranch, pendingMigrations } from '../../scripts/db/lib/migrations.mts';

const files = ['20261205000100_auth.sql', '20261205000200_company.sql', '20261216000100_quotes.sql'];

describe('pendingMigrations (ADR 0003 runner)', () => {
  it('a new database gets every migration, oldest first', () => {
    expect(pendingMigrations([...files].reverse(), [])).toEqual(files);
  });

  it('skips the ones already applied', () => {
    expect(pendingMigrations(files, ['20261205000100_auth.sql', '20261205000200_company.sql'])).toEqual([
      '20261216000100_quotes.sql',
    ]);
    expect(pendingMigrations(files, files)).toEqual([]);
  });

  it('refuses when an applied migration file is gone (renamed or deleted after deploy)', () => {
    expect(() => pendingMigrations(files.slice(1), files)).toThrow(/20261205000100_auth\.sql/);
  });

  it('refuses a pending migration older than the newest applied one (merged out of order)', () => {
    expect(() => pendingMigrations(files, ['20261205000100_auth.sql', '20261216000100_quotes.sql'])).toThrow(
      /20261205000200_company\.sql/,
    );
  });
});

describe('assertBranchAllowed: production is never touched by accident', () => {
  it('migrating production needs the explicit --production flag', () => {
    expect(() => assertBranchAllowed('migrate', 'production', { production: false })).toThrow(/--production/);
    expect(() => assertBranchAllowed('migrate', 'production', { production: true })).not.toThrow();
    expect(() => assertBranchAllowed('migrate', 'dev', { production: false })).not.toThrow();
  });

  it('seeding fictitious data or deleting refuses production, even with the flag', () => {
    expect(() => assertBranchAllowed('seed', 'production', { production: true })).toThrow(/production/);
    expect(() => assertBranchAllowed('delete', 'production', { production: true })).toThrow(/production/);
  });

  it('deleting refuses dev too: only throwaway branches are deleted by script', () => {
    expect(() => assertBranchAllowed('delete', 'dev', { production: false })).toThrow(/dev/);
    expect(() => assertBranchAllowed('delete', 'test-1234', { production: false })).not.toThrow();
  });

  it('refuses when the branch is unknown', () => {
    expect(() => assertBranchAllowed('migrate', '', { production: false })).toThrow(/NEON_BRANCH/);
  });
});

describe('assertSameBranch: the connection really is the branch the guard checked', () => {
  it('passes when Postgres reports the branch id the env names', () => {
    expect(() => assertSameBranch('br-dawn-1', 'br-dawn-1')).not.toThrow();
  });

  it('refuses a mismatch, e.g. a production URL with NEON_BRANCH=dev', () => {
    expect(() => assertSameBranch('br-dev-2', 'br-prod-1')).toThrow(/br-prod-1/);
  });

  it('refuses when the env does not name a branch id', () => {
    expect(() => assertSameBranch('', 'br-prod-1')).toThrow(/NEON_BRANCH_ID/);
  });
});
