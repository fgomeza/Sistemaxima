import { createHash } from 'node:crypto';

/**
 * The neon_auth.verification row that makes `code` the valid sign-in code for `email`. Neon Auth
 * stores `sign-in-otp-<email>` with `<base64url(sha256(code))>:<attempts>` (ADR 0003, phase 3).
 * Only e2e uses it, and only on its own throwaway branch.
 */
export function knownCodeRow(email: string, code: string) {
  return {
    identifier: `sign-in-otp-${email.toLowerCase()}`,
    value: `${createHash('sha256').update(code).digest('base64url')}:0`,
  };
}
