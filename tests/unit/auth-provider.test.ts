import { beforeEach, describe, expect, it, vi } from 'vitest';

// ADR 0003: the Supabase adapter keeps today's behaviour behind the AuthProvider interface.
vi.mock('server-only', () => ({}));
vi.mock('next/headers', () => ({ cookies: async () => ({ getAll: () => [], set: () => {} }) }));

const sb = vi.hoisted(() => ({
  auth: {
    getClaims: vi.fn(),
    signInWithOtp: vi.fn(),
    verifyOtp: vi.fn(),
    exchangeCodeForSession: vi.fn(),
    signOut: vi.fn(),
  },
  admin: {
    inviteUserByEmail: vi.fn(),
    listUsers: vi.fn(),
    getUserById: vi.fn(),
  },
}));
vi.mock('@supabase/ssr', () => ({ createServerClient: () => ({ auth: sb.auth }) }));
vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({ auth: { admin: sb.admin } }) }));

vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'http://127.0.0.1:54321');
vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'publishable');
vi.stubEnv('SUPABASE_SECRET_KEY', 'secret');
vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://app.example.test');

const { supabaseAuth } = await import('@/server/auth/supabase');
const USER = 'a0000000-0000-4000-8000-000000000001';

describe('Supabase AuthProvider (ADR 0003)', () => {
  beforeEach(() => {
    for (const group of [sb.auth, sb.admin]) for (const fn of Object.values(group)) fn.mockReset();
  });

  it('getUser: the verified JWT subject and email, or null without a session', async () => {
    sb.auth.getClaims.mockResolvedValueOnce({ data: { claims: { sub: USER, email: 'maria@example.test' } }, error: null });
    expect(await supabaseAuth.getUser()).toEqual({ id: USER, email: 'maria@example.test' });
    sb.auth.getClaims.mockResolvedValueOnce({ data: null, error: null });
    expect(await supabaseAuth.getUser()).toBeNull();
  });

  it('sendCode (Q6.2): only existing users, link back to /auth/confirm, errors never thrown', async () => {
    sb.auth.signInWithOtp.mockResolvedValueOnce({ error: { message: 'Signups not allowed' } });
    vi.spyOn(console, 'error').mockImplementationOnce(() => {});
    await expect(supabaseAuth.sendCode('maria@example.test')).resolves.toBeUndefined();
    expect(sb.auth.signInWithOtp).toHaveBeenCalledWith({
      email: 'maria@example.test',
      options: { shouldCreateUser: false, emailRedirectTo: 'https://app.example.test/auth/confirm' },
    });
  });

  it('verifyCode: true only when Supabase accepts the code', async () => {
    sb.auth.verifyOtp.mockResolvedValueOnce({ error: null });
    expect(await supabaseAuth.verifyCode('maria@example.test', '123456')).toBe(true);
    expect(sb.auth.verifyOtp).toHaveBeenCalledWith({ email: 'maria@example.test', token: '123456', type: 'email' });
    sb.auth.verifyOtp.mockResolvedValueOnce({ error: { message: 'expired' } });
    expect(await supabaseAuth.verifyCode('maria@example.test', '123456')).toBe(false);
  });

  it('createLogin: invites a new email, or finds the existing login by email', async () => {
    sb.admin.inviteUserByEmail.mockResolvedValueOnce({ data: { user: { id: USER } }, error: null });
    expect(await supabaseAuth.createLogin('maria@example.test')).toEqual({ ok: true, userId: USER });
    expect(sb.admin.inviteUserByEmail).toHaveBeenCalledWith('maria@example.test', {
      redirectTo: 'https://app.example.test/auth/confirm',
    });

    sb.admin.inviteUserByEmail.mockResolvedValueOnce({ data: { user: null }, error: { message: 'already registered' } });
    sb.admin.listUsers.mockResolvedValueOnce({ data: { users: [{ id: USER, email: 'Maria@Example.test' }] } });
    expect(await supabaseAuth.createLogin('maria@example.test')).toEqual({ ok: true, userId: USER });

    sb.admin.inviteUserByEmail.mockResolvedValueOnce({ data: { user: null }, error: { message: 'rate limit' } });
    sb.admin.listUsers.mockResolvedValueOnce({ data: { users: [] } });
    expect(await supabaseAuth.createLogin('nadie@example.test')).toEqual({
      ok: false,
      message: 'No se pudo invitar: rate limit',
    });
  });

  it('loginStatus: aceptada once the email is confirmed, pendiente before, null when unknown', async () => {
    sb.admin.getUserById.mockResolvedValueOnce({ data: { user: { email_confirmed_at: '2026-12-01T00:00:00Z' } }, error: null });
    expect(await supabaseAuth.loginStatus(USER)).toBe('aceptada');
    sb.admin.getUserById.mockResolvedValueOnce({ data: { user: { email_confirmed_at: null } }, error: null });
    expect(await supabaseAuth.loginStatus(USER)).toBe('pendiente');
    sb.admin.getUserById.mockResolvedValueOnce({ data: { user: null }, error: { message: 'not found' } });
    expect(await supabaseAuth.loginStatus(USER)).toBeNull();
  });

  it('resendInvite: sends the invitation again to the login email', async () => {
    sb.admin.getUserById.mockResolvedValueOnce({ data: { user: { email: 'maria@example.test' } }, error: null });
    sb.admin.inviteUserByEmail.mockResolvedValueOnce({ data: { user: { id: USER } }, error: null });
    expect(await supabaseAuth.resendInvite(USER)).toEqual({ ok: true, email: 'maria@example.test' });
  });

  it('confirmLink: accepts token_hash links and PKCE codes, rejects anything else', async () => {
    sb.auth.verifyOtp.mockResolvedValueOnce({ error: null });
    expect(await supabaseAuth.confirmLink(new URLSearchParams('token_hash=abc&type=invite'))).toBe(true);
    expect(sb.auth.verifyOtp).toHaveBeenCalledWith({ token_hash: 'abc', type: 'invite' });
    sb.auth.exchangeCodeForSession.mockResolvedValueOnce({ error: null });
    expect(await supabaseAuth.confirmLink(new URLSearchParams('code=xyz'))).toBe(true);
    expect(await supabaseAuth.confirmLink(new URLSearchParams('token_hash=abc&type=bogus'))).toBe(false);
  });
});
