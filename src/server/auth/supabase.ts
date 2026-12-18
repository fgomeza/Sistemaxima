import 'server-only';
import { createClient, type EmailOtpType } from '@supabase/supabase-js';
import { publicEnv } from '@/lib/env';
import type { Database } from '../database.types';
import { supabaseServerClient } from '../db/supabase';
import type { AuthProvider } from './types';

const LINK_TYPES: EmailOtpType[] = ['email', 'magiclink', 'invite', 'signup', 'recovery', 'email_change'];

/**
 * Secret-key client: bypasses RLS. Only for Auth admin calls (inviting founders); never for
 * reading business data.
 */
function adminClient() {
  const { url } = publicEnv();
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) throw new Error('Missing SUPABASE_SECRET_KEY');
  return createClient<Database>(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

const confirmUrl = () => `${publicEnv().siteUrl}/auth/confirm`;

export const supabaseAuth: AuthProvider = {
  async getUser() {
    const supabase = await supabaseServerClient();
    // getClaims verifies the JWT locally (no Auth round trip with asymmetric signing keys).
    const { data, error } = await supabase.auth.getClaims();
    const claims = data?.claims;
    if (error || !claims?.sub) return null;
    return { id: claims.sub, email: typeof claims.email === 'string' ? claims.email : null };
  },

  async sendCode(email) {
    const supabase = await supabaseServerClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false, emailRedirectTo: confirmUrl() },
    });
    // Same answer whether or not the address exists, so the form does not reveal who has access.
    if (error) console.error('signInWithOtp', error.message);
  },

  async verifyCode(email, code) {
    const supabase = await supabaseServerClient();
    const { error } = await supabase.auth.verifyOtp({ email, token: code, type: 'email' });
    return !error;
  },

  async signOut() {
    const supabase = await supabaseServerClient();
    await supabase.auth.signOut();
  },

  async createLogin(email) {
    const admin = adminClient();
    const invited = await admin.auth.admin.inviteUserByEmail(email, { redirectTo: confirmUrl() });
    if (invited.data.user) return { ok: true, userId: invited.data.user.id };
    // Already registered: find the existing login by email.
    const { data: list } = await admin.auth.admin.listUsers({ perPage: 1000 });
    const existing = list?.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (existing) return { ok: true, userId: existing.id };
    return { ok: false, message: `No se pudo invitar: ${invited.error?.message ?? 'error desconocido'}` };
  },

  // Pending = the email was never confirmed: the person neither opened the invite link nor
  // logged in with a code.
  async loginStatus(userId) {
    const { data, error } = await adminClient().auth.admin.getUserById(userId);
    if (error || !data.user) return null;
    return data.user.email_confirmed_at ? 'aceptada' : 'pendiente';
  },

  async resendInvite(userId) {
    const admin = adminClient();
    const { data: login } = await admin.auth.admin.getUserById(userId);
    const email = login.user?.email;
    if (!email) return { ok: false, message: 'No se encontró el correo de su acceso.' };
    const invited = await admin.auth.admin.inviteUserByEmail(email, { redirectTo: confirmUrl() });
    if (invited.error) return { ok: false, message: `No se pudo reenviar: ${invited.error.message}` };
    return { ok: true, email };
  },

  // Link from the login and invite emails. Two formats:
  // - token_hash: our templates (supabase/templates); works on any device.
  // - code: Supabase's default template (PKCE). Works only in the browser that asked for it,
  //   because the code verifier lives in that browser's cookies. Used while the hosted project
  //   has no custom SMTP, which Supabase requires before templates can be edited.
  async confirmLink(params) {
    const supabase = await supabaseServerClient();
    const tokenHash = params.get('token_hash');
    const type = params.get('type') as EmailOtpType | null;
    const code = params.get('code');
    if (tokenHash && type && LINK_TYPES.includes(type)) {
      const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
      return !error;
    }
    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      return !error;
    }
    return false;
  },
};
