import { describe, expect, it } from 'vitest';
import {
  assertBranchAllowed,
  assertSameBranch,
  assertThrowawayBranch,
  pendingMigrations,
  refreshSchemaArgs,
} from '../../scripts/db/lib/migrations.mts';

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

  it('granting the founder role on production needs --production too (a real login, set up by Fran)', () => {
    expect(() => assertBranchAllowed('founder', 'production', { production: false })).toThrow(/--production/);
    expect(() => assertBranchAllowed('founder', 'production', { production: true })).not.toThrow();
    expect(() => assertBranchAllowed('founder', 'dev', { production: false })).not.toThrow();
  });

  it('copying real data (phase 6) goes into production only with --production, and never into dev', () => {
    expect(() => assertBranchAllowed('copy', 'production', { production: false })).toThrow(/--production/);
    expect(() => assertBranchAllowed('copy', 'production', { production: true })).not.toThrow();
    expect(() => assertBranchAllowed('copy', 'dev', { production: true })).toThrow(/dev/);
    expect(() => assertBranchAllowed('copy', 'copy-20261218', { production: false })).not.toThrow();
  });

  it('refuses when the branch is unknown', () => {
    expect(() => assertBranchAllowed('migrate', '', { production: false })).toThrow(/NEON_BRANCH/);
  });
});

describe('assertThrowawayBranch: tests write and reset data, so never on production or dev', () => {
  const branch = { id: 'br-test-1', name: 'test-1', default: false, protected: false, expires_at: '2026-12-18T00:00:00Z' };

  it('accepts a throwaway branch that expires', () => {
    expect(() => assertThrowawayBranch(branch)).not.toThrow();
  });

  it('refuses the default branch (production) by its flag, whatever its name', () => {
    expect(() => assertThrowawayBranch({ ...branch, name: 'renamed', default: true })).toThrow(/default/);
  });

  it('refuses a protected branch', () => {
    expect(() => assertThrowawayBranch({ ...branch, protected: true })).toThrow(/protected/);
  });

  it('refuses production and dev by name', () => {
    expect(() => assertThrowawayBranch({ ...branch, name: 'production' })).toThrow(/production/);
    expect(() => assertThrowawayBranch({ ...branch, name: 'dev' })).toThrow(/dev/);
  });

  it('refuses a branch with no expiry: test branches always have the safety net', () => {
    expect(() => assertThrowawayBranch({ ...branch, expires_at: undefined })).toThrow(/expir/);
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

describe('refreshSchemaArgs (ADR 0003)', () => {
  // Neon's Data API does not hear `notify pgrst`: until its schema cache is refreshed it kept
  // answering from the state before the migration, losing the user's identity on some requests
  // (seen on a branch in phase 3).
  it('refreshes the Data API schema cache of the migrated branch', () => {
    expect(refreshSchemaArgs('dev')).toEqual(['data-api', 'refresh-schema', '--branch', 'dev']);
  });

  it('needs a branch name', () => {
    expect(() => refreshSchemaArgs('')).toThrow(/NEON_BRANCH/);
  });
});
