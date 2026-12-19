// No 'server-only': src/proxy.ts reads the Auth settings too. Values are never logged.

/** httpOnly cookie holding the user's Data API JWT between requests (see src/server/db/neon.ts). */
export const DATA_TOKEN_COOKIE = 'sx-data-token';

export interface NeonAuthConfig {
  baseUrl: string;
  cookieSecret: string;
}

/**
 * Neon Auth settings (ADR 0003), or null when the branch's Auth URL or the cookie secret is missing.
 * The proxy then lets requests through, like Supabase without its URL.
 */
export function neonAuthConfig(): NeonAuthConfig | null {
  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  const cookieSecret = process.env.NEON_AUTH_COOKIE_SECRET;
  if (!baseUrl || !cookieSecret) return null;
  if (cookieSecret.length < 32) {
    throw new Error('NEON_AUTH_COOKIE_SECRET must be at least 32 characters: openssl rand -base64 32.');
  }
  return { baseUrl, cookieSecret };
}

/** A required Neon setting for the server (see .env.example). */
export function neonEnv(
  name: 'NEON_DATA_API_URL' | 'NEON_API_KEY' | 'NEON_PROJECT_ID' | 'NEON_BRANCH_ID' | 'DATABASE_URL',
): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing ${name} for DB_PROVIDER=neon (see .env.example).`);
  return value;
}
