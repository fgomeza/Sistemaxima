import { describe, expect, it } from 'vitest';
import { e2eServerEnv } from '../../scripts/db/lib/test-branch.mts';

// npm run test:e2e starts the app against its own throwaway Neon branch. The parent env comes from
// .env.local, which points at production: none of that may reach the test server.
describe('e2eServerEnv (npm run test:e2e)', () => {
  const parent = {
    PATH: '/usr/bin',
    DB_PROVIDER: 'supabase',
    DATABASE_URL: 'postgres://production',
    NEON_BRANCH: 'production',
    NEON_BRANCH_ID: 'br-production',
    NEON_AUTH_BASE_URL: 'https://production-auth',
    NEON_DATA_API_URL: 'https://production-api',
    NEON_AUTH_COOKIE_SECRET: 'the-production-cookie-secret-0123456789',
    NEON_API_KEY: 'real-key',
    NEXT_PUBLIC_SITE_URL: 'https://sistemaxima.example',
  };
  const branch = {
    NEON_BRANCH: 'e2e-1',
    NEON_BRANCH_ID: 'br-e2e-1',
    DATABASE_URL: 'postgres://e2e',
    DATABASE_URL_UNPOOLED: 'postgres://e2e-direct',
    NEON_AUTH_BASE_URL: 'https://e2e-auth',
    NEON_AUTH_JWKS_URL: 'https://e2e-auth/jwks',
    NEON_DATA_API_URL: 'https://e2e-api',
  };
  const env = e2eServerEnv(parent, branch, 3124);

  it('points every Neon variable at the test branch', () => {
    expect(env).toMatchObject({ ...branch, DB_PROVIDER: 'neon' });
  });

  it('serves the app on its own port, so a running npm run dev is never reused', () => {
    expect(env.NEXT_PUBLIC_SITE_URL).toBe('http://localhost:3124');
    expect(env.E2E_PORT).toBe('3124');
  });

  it('never carries the real Neon API key or cookie secret', () => {
    expect(env.NEON_API_KEY).toBe('');
    expect(env.NEON_AUTH_COOKIE_SECRET).not.toBe(parent.NEON_AUTH_COOKIE_SECRET);
    expect(env.NEON_AUTH_COOKIE_SECRET!.length).toBeGreaterThanOrEqual(32);
  });

  it('keeps the rest of the parent env (PATH)', () => {
    expect(env.PATH).toBe('/usr/bin');
  });
});
