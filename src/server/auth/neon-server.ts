import 'server-only';
import { createNeonAuth, type NeonAuth } from '@neon/auth/next/server';
import { neonAuthConfig } from './neon-env';

let instance: NeonAuth | undefined;

/**
 * The Neon Auth server for this branch (Managed Better Auth, ADR 0003). Its methods read and write
 * the session cookies of the current request through next/headers.
 */
export function neonAuthServer(): NeonAuth {
  if (!instance) {
    const config = neonAuthConfig();
    if (!config) throw new Error('Missing NEON_AUTH_BASE_URL or NEON_AUTH_COOKIE_SECRET (see .env.example).');
    instance = createNeonAuth({ baseUrl: config.baseUrl, cookies: { secret: config.cookieSecret } });
  }
  return instance;
}
