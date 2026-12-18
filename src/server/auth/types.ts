export interface AuthUser {
  id: string;
  email: string | null;
}

export type LoginStatus = 'pendiente' | 'aceptada';

/**
 * Everything the app needs from a login provider (ADR 0003). Methods run on the server for the
 * current request; admin methods (createLogin, loginStatus, resendInvite) are called only after
 * requireFounder().
 */
export interface AuthProvider {
  /** The signed-in user, or null. */
  getUser(): Promise<AuthUser | null>;
  /** Q6.2: emails a 6-digit code to an existing login. Never throws or reveals whether the email exists. */
  sendCode(email: string): Promise<void>;
  /** Signs in with the code; false when it is wrong or expired. */
  verifyCode(email: string, code: string): Promise<boolean>;
  signOut(): Promise<void>;
  /** Creates (or finds) the login for an email, for founder access (AR-004). */
  createLogin(email: string): Promise<{ ok: true; userId: string } | { ok: false; message: string }>;
  /** Whether the person has used their access yet; null when the login is unknown. */
  loginStatus(userId: string): Promise<LoginStatus | null>;
  /** Sends the invitation email again to a login that has not accepted it. */
  resendInvite(userId: string): Promise<{ ok: true; email: string } | { ok: false; message: string }>;
  /** Signs in from an emailed link (/auth/confirm); false when the link is invalid or expired. */
  confirmLink(params: URLSearchParams): Promise<boolean>;
}
