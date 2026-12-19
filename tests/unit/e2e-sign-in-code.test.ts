import { describe, expect, it } from 'vitest';
import { knownCodeRow } from '../../e2e/sign-in-code';

// e2e signs in through the real code form on a throwaway Neon branch. Neon Auth stores only a hash
// of the code it emailed (ADR 0003, phase 3), so the test replaces it with the hash of a code it
// knows. Format: identifier `sign-in-otp-<email>`, value `<base64url(sha256(code))>:<attempts>`.
describe('knownCodeRow (e2e sign-in on Neon)', () => {
  it('stores the SHA-256 of the code in base64url, with no attempts used', () => {
    expect(knownCodeRow('fran@example.test', '123456')).toEqual({
      identifier: 'sign-in-otp-fran@example.test',
      value: 'jZae727K08KaOmKSgOaGzww_XVqGr_PKEgIMkjrcbJI:0',
    });
  });

  it('uses the email in lower case, as Neon Auth does', () => {
    expect(knownCodeRow('Fran@Example.test', '123456').identifier).toBe('sign-in-otp-fran@example.test');
  });
});
