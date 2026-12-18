import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
const { dbProvider } = await import('@/server/provider');

describe('DB_PROVIDER switch (ADR 0003)', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('is required: a missing value fails loudly instead of guessing a database', () => {
    vi.stubEnv('DB_PROVIDER', '');
    expect(() => dbProvider()).toThrow(/DB_PROVIDER/);
  });

  it('rejects unknown providers', () => {
    vi.stubEnv('DB_PROVIDER', 'mysql');
    expect(() => dbProvider()).toThrow(/DB_PROVIDER/);
  });

  it.each(['supabase', 'neon'] as const)('accepts %s', (value) => {
    vi.stubEnv('DB_PROVIDER', value);
    expect(dbProvider()).toBe(value);
  });
});
