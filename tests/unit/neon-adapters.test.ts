import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// ADR 0003, phase 3: the Neon adapters behind the same seams as Supabase. The SDKs are mocked; the
// real calls were checked on a throwaway branch (docs/adr/0003-neon.md).
vi.mock('server-only', () => ({}));

const neon = vi.hoisted(() => ({
  server: {
    getSession: vi.fn(),
    token: vi.fn(),
    signOut: vi.fn(),
    signIn: { emailOtp: vi.fn() },
    emailOtp: { sendVerificationOtp: vi.fn() },
    handler: vi.fn(),
  },
  createNeonAuth: vi.fn(),
  processAuthMiddleware: vi.fn(),
  sqlQuery: vi.fn(),
  postgrest: vi.fn(),
  jar: new Map<string, { value: string; options?: Record<string, unknown> }>(),
}));
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (neon.jar.has(name) ? { name, value: neon.jar.get(name)!.value } : undefined),
    set: (name: string, value: string, options?: Record<string, unknown>) => neon.jar.set(name, { value, options }),
    delete: (name: string) => neon.jar.delete(name),
  }),
}));
vi.mock('@neon/auth/next/server', () => ({
  createNeonAuth: (config: unknown) => {
    neon.createNeonAuth(config);
    return neon.server;
  },
}));
vi.mock('@neon/auth/server', () => ({
  processAuthMiddleware: neon.processAuthMiddleware,
  NEON_AUTH_HEADER_MIDDLEWARE_NAME: 'x-neon-auth-middleware',
}));
vi.mock('@neondatabase/serverless', () => ({ neon: () => ({ query: neon.sqlQuery }) }));
vi.mock('@neon/postgrest-js', () => ({
  NeonPostgrestClient: class {
    constructor(options: unknown) {
      neon.postgrest(options);
    }
  },
}));

const SECRET = 'x'.repeat(32);
vi.stubEnv('DB_PROVIDER', 'neon');
vi.stubEnv('NEON_AUTH_BASE_URL', 'https://ep-test.neonauth.example.test/neondb/auth');
vi.stubEnv('NEON_AUTH_COOKIE_SECRET', SECRET);
vi.stubEnv('NEON_DATA_API_URL', 'https://ep-test.apirest.example.test/neondb/rest/v1');
vi.stubEnv('NEON_API_KEY', 'api-key');
vi.stubEnv('NEON_PROJECT_ID', 'project-1');
vi.stubEnv('NEON_BRANCH_ID', 'br-test-1');
vi.stubEnv('DATABASE_URL', 'postgresql://user:pw@ep-test.example.test/neondb');

const { neonAuth } = await import('@/server/auth/neon');
const { authProvider } = await import('@/server/auth');
const { dataClient } = await import('@/server/db');
const { neonProxySession } = await import('@/server/auth/neon-proxy');
const { neonAuthConfig } = await import('@/server/auth/neon-env');
const { authRouteHandlers } = await import('@/server/auth/route');

const USER = '6f1c2b1e-0000-4000-8000-000000000001';

beforeEach(() => {
  for (const fn of [
    neon.server.getSession,
    neon.server.token,
    neon.server.signOut,
    neon.server.signIn.emailOtp,
    neon.server.emailOtp.sendVerificationOtp,
    neon.processAuthMiddleware,
    neon.sqlQuery,
    neon.postgrest,
  ]) {
    fn.mockReset();
  }
  vi.unstubAllGlobals();
  neon.jar.clear();
});

/** An unsigned JWT-shaped token: only its payload matters to the app (the Data API verifies it). */
function jwt(sub: string, secondsLeft: number) {
  const part = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${part({ alg: 'EdDSA' })}.${part({ sub, exp: Math.floor(Date.now() / 1000) + secondsLeft })}.sig`;
}
const session = (id: string) => ({ data: { session: {}, user: { id, email: 'maria@example.test' } }, error: null });

describe('Neon AuthProvider (ADR 0003)', () => {
  it('DB_PROVIDER=neon selects the Neon adapter', () => {
    expect(authProvider()).toBe(neonAuth);
  });

  it('getUser: the session user, or null without a session', async () => {
    neon.server.getSession.mockResolvedValueOnce({ data: { session: {}, user: { id: USER, email: 'maria@example.test' } }, error: null });
    expect(await neonAuth.getUser()).toEqual({ id: USER, email: 'maria@example.test' });
    neon.server.getSession.mockResolvedValueOnce({ data: { session: null, user: null }, error: null });
    expect(await neonAuth.getUser()).toBeNull();
    neon.server.getSession.mockResolvedValueOnce({ data: null, error: { message: 'down' } });
    expect(await neonAuth.getUser()).toBeNull();
    expect(neon.createNeonAuth).toHaveBeenCalledWith({
      baseUrl: 'https://ep-test.neonauth.example.test/neondb/auth',
      cookies: { secret: SECRET },
    });
  });

  it('sendCode (Q6.2): a sign-in code; errors are logged, never thrown', async () => {
    neon.server.emailOtp.sendVerificationOtp.mockResolvedValueOnce({ data: null, error: { message: 'rate limited' } });
    const log = vi.spyOn(console, 'error').mockImplementationOnce(() => {});
    await expect(neonAuth.sendCode('maria@example.test')).resolves.toBeUndefined();
    expect(neon.server.emailOtp.sendVerificationOtp).toHaveBeenCalledWith({ email: 'maria@example.test', type: 'sign-in' });
    expect(log).toHaveBeenCalled();
  });

  it('verifyCode: true only when Neon Auth accepts the code', async () => {
    neon.server.signIn.emailOtp.mockResolvedValueOnce({ data: { user: { id: USER } }, error: null });
    expect(await neonAuth.verifyCode('maria@example.test', '123456')).toBe(true);
    expect(neon.server.signIn.emailOtp).toHaveBeenCalledWith({ email: 'maria@example.test', otp: '123456' });
    neon.server.signIn.emailOtp.mockResolvedValueOnce({ data: null, error: { message: 'Invalid OTP', code: 'INVALID_OTP' } });
    expect(await neonAuth.verifyCode('maria@example.test', '000000')).toBe(false);
  });

  it('signOut ends the Neon Auth session and drops the cached Data API token', async () => {
    neon.jar.set('sx-data-token', { value: jwt(USER, 600) });
    neon.server.signOut.mockResolvedValueOnce({ data: { success: true }, error: null });
    await neonAuth.signOut();
    expect(neon.server.signOut).toHaveBeenCalled();
    expect(neon.jar.has('sx-data-token')).toBe(false);
  });

  it('createLogin: reuses the login with that email (case-insensitive), without the Neon API', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    neon.sqlQuery.mockResolvedValueOnce([{ id: USER }]);
    expect(await neonAuth.createLogin('Maria@Example.test')).toEqual({ ok: true, userId: USER });
    expect(neon.sqlQuery.mock.calls[0][0]).toMatch(/from neon_auth\."user" where lower\(email\) = lower\(\$1\)/);
    expect(neon.sqlQuery.mock.calls[0][1]).toEqual(['Maria@Example.test']);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('createLogin: a new email is created on this branch through the Neon API (no invite email)', async () => {
    const fetch = vi.fn().mockResolvedValueOnce(Response.json({ id: USER }, { status: 201 }));
    vi.stubGlobal('fetch', fetch);
    neon.sqlQuery.mockResolvedValueOnce([]);
    expect(await neonAuth.createLogin('nueva@example.test')).toEqual({ ok: true, userId: USER });
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe('https://console.neon.tech/api/v2/projects/project-1/branches/br-test-1/auth/users');
    expect(init.method).toBe('POST');
    expect(init.headers.Authorization).toBe('Bearer api-key');
    expect(JSON.parse(init.body)).toEqual({ email: 'nueva@example.test' });
  });

  it('createLogin: a Neon API failure becomes a Spanish message', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(Response.json({ message: 'quota exceeded' }, { status: 429 })));
    neon.sqlQuery.mockResolvedValueOnce([]);
    expect(await neonAuth.createLogin('nueva@example.test')).toEqual({
      ok: false,
      message: 'No se pudo crear el acceso: quota exceeded',
    });
  });

  it('loginStatus: aceptada once they signed in with a code (email verified), pendiente before, null when unknown', async () => {
    neon.sqlQuery.mockResolvedValueOnce([{ verified: true }]);
    expect(await neonAuth.loginStatus(USER)).toBe('aceptada');
    expect(neon.sqlQuery.mock.calls[0][1]).toEqual([USER]);
    neon.sqlQuery.mockResolvedValueOnce([{ verified: false }]);
    expect(await neonAuth.loginStatus(USER)).toBe('pendiente');
    neon.sqlQuery.mockResolvedValueOnce([]);
    expect(await neonAuth.loginStatus(USER)).toBeNull();
  });

  it('confirmLink: Neon sends no links, so every link is rejected', async () => {
    expect(await neonAuth.confirmLink(new URLSearchParams('token_hash=abc&type=invite'))).toBe(false);
  });
});

describe('Neon env (ADR 0003)', () => {
  it('missing Auth URL or cookie secret means not configured; a short secret is an error', () => {
    expect(neonAuthConfig()).toEqual({ baseUrl: 'https://ep-test.neonauth.example.test/neondb/auth', cookieSecret: SECRET });
    vi.stubEnv('NEON_AUTH_COOKIE_SECRET', '');
    expect(neonAuthConfig()).toBeNull();
    vi.stubEnv('NEON_AUTH_COOKIE_SECRET', 'short');
    expect(() => neonAuthConfig()).toThrow(/NEON_AUTH_COOKIE_SECRET.*32/);
    vi.stubEnv('NEON_AUTH_COOKIE_SECRET', SECRET);
  });
});

describe('Neon data client (ADR 0003)', () => {
  it("queries the Data API with the user's Neon Auth JWT, so RLS decides every row", async () => {
    const token = jwt(USER, 900);
    neon.server.getSession.mockResolvedValue(session(USER));
    neon.server.token.mockResolvedValueOnce({ data: { token }, error: null });
    await dataClient();
    expect(neon.postgrest).toHaveBeenCalledWith({
      dataApiUrl: 'https://ep-test.apirest.example.test/neondb/rest/v1',
      options: { global: expect.objectContaining({ headers: { Authorization: `Bearer ${token}` } }) },
    });
  });

  it('keeps the JWT in an httpOnly cookie until a minute before it expires (Neon Auth rate-limits /token)', async () => {
    const token = jwt(USER, 900);
    neon.server.getSession.mockResolvedValue(session(USER));
    neon.server.token.mockResolvedValueOnce({ data: { token }, error: null });
    await dataClient();
    await dataClient();
    expect(neon.server.token).toHaveBeenCalledTimes(1);
    const stored = neon.jar.get('sx-data-token');
    expect(stored?.value).toBe(token);
    expect(stored?.options).toMatchObject({ httpOnly: true, secure: true, sameSite: 'lax', path: '/' });
    expect(stored?.options?.maxAge).toBeGreaterThan(830);
    expect(stored?.options?.maxAge).toBeLessThanOrEqual(840);
  });

  it("never reuses another user's token or one about to expire", async () => {
    neon.server.getSession.mockResolvedValue(session(USER));
    const fresh = jwt(USER, 900);
    neon.server.token.mockResolvedValue({ data: { token: fresh }, error: null });

    neon.jar.set('sx-data-token', { value: jwt('someone-else', 900) });
    await dataClient();
    neon.jar.set('sx-data-token', { value: jwt(USER, 30) });
    await dataClient();
    neon.jar.set('sx-data-token', { value: 'not-a-jwt' });
    await dataClient();

    expect(neon.server.token).toHaveBeenCalledTimes(3);
    for (const [options] of neon.postgrest.mock.calls) {
      expect(options.options.global.headers.Authorization).toBe(`Bearer ${fresh}`);
    }
  });

  it('refuses to build a client without a session or a token (never falls back to the anonymous role)', async () => {
    neon.server.getSession.mockResolvedValueOnce({ data: { session: null, user: null }, error: null });
    await expect(dataClient()).rejects.toThrow(/session/i);
    neon.server.getSession.mockResolvedValueOnce(session(USER));
    neon.server.token.mockResolvedValueOnce({ data: null, error: { message: 'Too many requests', status: 429 } });
    await expect(dataClient()).rejects.toThrow(/token/i);
    expect(neon.postgrest).not.toHaveBeenCalled();
  });
});

describe('Neon proxy session (ADR 0003)', () => {
  const request = (path: string) => new NextRequest(new URL(path, 'http://localhost:3000'));

  it('a verified session is signed in, and refreshed cookies ride on the response', async () => {
    neon.processAuthMiddleware.mockResolvedValueOnce({
      action: 'allow',
      headers: { 'x-neon-auth-middleware': 'true' },
      cookies: ['__Secure-neon-auth.local.session_data=abc; Path=/; HttpOnly; Secure'],
    });
    const { response, signedIn, configured } = await neonProxySession(request('/trabajos'));
    expect({ signedIn, configured }).toEqual({ signedIn: true, configured: true });
    expect(response.headers.getSetCookie()).toEqual(['__Secure-neon-auth.local.session_data=abc; Path=/; HttpOnly; Secure']);
    expect(neon.processAuthMiddleware).toHaveBeenCalledWith(
      expect.objectContaining({ pathname: '/trabajos', skipRoutes: [], loginUrl: '/login', cookieSecret: SECRET }),
    );
  });

  it('no session is signed out; stale-cookie cleanup still rides on the response', async () => {
    neon.processAuthMiddleware.mockResolvedValueOnce({
      action: 'redirect_login',
      redirectUrl: new URL('http://localhost:3000/login'),
      cookies: ['__Secure-neon-auth.local.session_data=; Max-Age=0'],
    });
    const { response, signedIn } = await neonProxySession(request('/trabajos'));
    expect(signedIn).toBe(false);
    expect(response.status).toBe(200);
    expect(response.headers.getSetCookie()).toEqual(['__Secure-neon-auth.local.session_data=; Max-Age=0']);
  });

  it('the login page is let through without a session check', async () => {
    neon.processAuthMiddleware.mockResolvedValueOnce({ action: 'allow' });
    expect((await neonProxySession(request('/login'))).signedIn).toBe(false);
  });

  it('without the Auth URL or cookie secret the proxy is not configured', async () => {
    vi.stubEnv('NEON_AUTH_BASE_URL', '');
    expect((await neonProxySession(request('/'))).configured).toBe(false);
    expect(neon.processAuthMiddleware).not.toHaveBeenCalled();
    vi.stubEnv('NEON_AUTH_BASE_URL', 'https://ep-test.neonauth.example.test/neondb/auth');
  });
});

describe('/api/auth route (ADR 0003)', () => {
  it('on Neon it is the Neon Auth proxy handler', () => {
    const handlers = { GET: vi.fn(), POST: vi.fn() };
    neon.server.handler.mockReturnValueOnce(handlers);
    expect(authRouteHandlers()).toBe(handlers);
  });

  it('on Supabase it does not exist (404)', async () => {
    vi.stubEnv('DB_PROVIDER', 'supabase');
    const res = await authRouteHandlers().POST(new Request('http://localhost:3000/api/auth/sign-in/email'));
    expect(res.status).toBe(404);
    vi.stubEnv('DB_PROVIDER', 'neon');
  });
});
