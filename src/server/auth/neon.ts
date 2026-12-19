import 'server-only';
import { neon } from '@neondatabase/serverless';
import { cookies } from 'next/headers';
import { DATA_TOKEN_COOKIE, neonEnv } from './neon-env';
import { neonAuthServer } from './neon-server';
import type { AuthProvider } from './types';

const NEON_API = 'https://console.neon.tech/api/v2';

/**
 * Owner connection to the branch, over HTTP. Like Supabase's secret key it bypasses RLS: only for
 * reading logins (neon_auth is not exposed through the Data API), never for business data.
 */
function adminSql() {
  return neon(neonEnv('DATABASE_URL'));
}

async function findLoginByEmail(email: string): Promise<string | null> {
  const rows = await adminSql().query('select id from neon_auth."user" where lower(email) = lower($1) limit 1', [email]);
  return (rows[0]?.id as string | undefined) ?? null;
}

/**
 * Neon Auth creates logins only through the Neon API, which assigns the id. No email is sent: the
 * founder tells the person to sign in with a code (ADR 0003).
 */
async function createLoginOnBranch(email: string) {
  const url = `${NEON_API}/projects/${neonEnv('NEON_PROJECT_ID')}/branches/${neonEnv('NEON_BRANCH_ID')}/auth/users`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${neonEnv('NEON_API_KEY')}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ email }),
  });
  const body = (await res.json().catch(() => null)) as { id?: string; message?: string } | null;
  if (!res.ok || !body?.id) {
    return { ok: false as const, message: `No se pudo crear el acceso: ${body?.message ?? `error ${res.status}`}` };
  }
  return { ok: true as const, userId: body.id };
}

export const neonAuth: AuthProvider = {
  async getUser() {
    // Served from the signed session-data cookie for 5 minutes, then checked with Neon Auth.
    const { data } = await neonAuthServer().getSession();
    const user = data?.user;
    if (!user) return null;
    return { id: user.id, email: user.email ?? null };
  },

  async sendCode(email) {
    // Sign-up is disabled on every branch: an unknown email gets the same answer and no email.
    const { error } = await neonAuthServer().emailOtp.sendVerificationOtp({ email, type: 'sign-in' });
    if (error) console.error('sendVerificationOtp', error.message);
  },

  async verifyCode(email, code) {
    const { error } = await neonAuthServer().signIn.emailOtp({ email, otp: code });
    return !error;
  },

  async signOut() {
    await neonAuthServer().signOut();
    (await cookies()).delete(DATA_TOKEN_COOKIE);
  },

  async createLogin(email) {
    const existing = await findLoginByEmail(email);
    if (existing) return { ok: true, userId: existing };
    return createLoginOnBranch(email);
  },

  // Signing in with a code marks the email verified (checked on a branch, ADR 0003).
  async loginStatus(userId) {
    const rows = await adminSql().query('select "emailVerified" as verified from neon_auth."user" where id = $1', [userId]);
    if (rows.length === 0) return null;
    return rows[0].verified ? 'aceptada' : 'pendiente';
  },

  // Neon sends codes, never links: /auth/confirm is for Supabase emails only.
  async confirmLink() {
    return false;
  },
};
