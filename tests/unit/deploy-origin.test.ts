import { describe, expect, it } from 'vitest';
import { deployOrigin } from '../../scripts/db/lib/deploy-origin.mts';

// Neon Auth rejects sign-in from an origin that is not on the branch's trusted domains
// (INVALID_ORIGIN), and our server forwards the browser's origin. Preview URLs change per PR and
// the only wildcard that matches them, *.netlify.app, would trust every Netlify site. So each
// Netlify build trusts its own exact URL (npm run db:trust-origin).
describe('deployOrigin (npm run db:trust-origin)', () => {
  const site = { URL: 'https://sistemaxima.netlify.app', DEPLOY_PRIME_URL: 'https://deploy-preview-12--sistemaxima.netlify.app' };

  it('production trusts the main site URL', () => {
    expect(deployOrigin({ ...site, CONTEXT: 'production' })).toBe('https://sistemaxima.netlify.app');
  });

  it('a deploy preview or branch deploy trusts its own URL', () => {
    expect(deployOrigin({ ...site, CONTEXT: 'deploy-preview' })).toBe('https://deploy-preview-12--sistemaxima.netlify.app');
    expect(deployOrigin({ ...site, CONTEXT: 'branch-deploy', DEPLOY_PRIME_URL: 'https://fix--sistemaxima.netlify.app' })).toBe(
      'https://fix--sistemaxima.netlify.app',
    );
  });

  it('outside Netlify there is nothing to trust (localhost is allowed by Neon)', () => {
    expect(deployOrigin({})).toBeNull();
  });

  it('keeps only the origin: no path or trailing slash', () => {
    expect(deployOrigin({ CONTEXT: 'production', URL: 'https://sistemaxima.example/' })).toBe('https://sistemaxima.example');
  });

  it('refuses anything but https', () => {
    expect(() => deployOrigin({ CONTEXT: 'production', URL: 'http://sistemaxima.example' })).toThrow(/https/);
  });
});
