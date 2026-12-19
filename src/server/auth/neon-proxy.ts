import { NEON_AUTH_HEADER_MIDDLEWARE_NAME, processAuthMiddleware } from '@neon/auth/server';
import { NextResponse, type NextRequest } from 'next/server';
import { neonAuthConfig } from './neon-env';
import type { ProxySession } from './proxy';

// No 'server-only' here: this runs inside src/proxy.ts.

/**
 * Checks and refreshes the Neon Auth session, the same steps as Neon's own middleware, but leaves
 * the redirect and the 401 to src/proxy.ts so both providers behave the same.
 */
export async function neonProxySession(request: NextRequest): Promise<ProxySession> {
  const config = neonAuthConfig();
  if (!config) return { response: NextResponse.next({ request }), signedIn: false, configured: false };

  const result = await processAuthMiddleware({
    request,
    pathname: request.nextUrl.pathname,
    // Nothing is public to Neon: src/proxy.ts decides that. /login skips the session check.
    skipRoutes: [],
    loginUrl: '/login',
    baseUrl: config.baseUrl,
    cookieSecret: config.cookieSecret,
  });

  switch (result.action) {
    case 'allow': {
      const headers = new Headers(request.headers);
      for (const [key, value] of Object.entries(result.headers ?? {})) headers.set(key, value);
      const response = NextResponse.next({ request: { headers } });
      for (const cookie of result.cookies ?? []) response.headers.append('Set-Cookie', cookie);
      // The marker header is set only after a session was verified (not on /login).
      return { response, signedIn: result.headers?.[NEON_AUTH_HEADER_MIDDLEWARE_NAME] === 'true', configured: true };
    }
    case 'redirect_login': {
      const response = NextResponse.next({ request });
      for (const cookie of result.cookies ?? []) response.headers.append('Set-Cookie', cookie);
      return { response, signedIn: false, configured: true };
    }
    case 'redirect_oauth': {
      // Social sign-in is not used; complete Neon's flow if a verifier ever arrives.
      const response = NextResponse.redirect(result.redirectUrl);
      for (const cookie of result.cookies) response.headers.append('Set-Cookie', cookie);
      return { response, signedIn: true, configured: true };
    }
  }
}
