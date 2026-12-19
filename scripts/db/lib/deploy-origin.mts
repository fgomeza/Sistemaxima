/**
 * The origin a Netlify build serves, which its Neon branch must trust for sign-in (ADR 0003).
 * Neon Auth rejects sign-in from an untrusted Origin (INVALID_ORIGIN) and our server forwards the
 * browser's. Netlify sets CONTEXT, URL (the main site) and DEPLOY_PRIME_URL (this deploy).
 * Outside Netlify: null (Neon allows localhost).
 */
export function deployOrigin(env: Record<string, string | undefined>): string | null {
  const url = env.CONTEXT === 'production' ? env.URL : env.CONTEXT ? env.DEPLOY_PRIME_URL : undefined;
  if (!url) return null;
  const { protocol, origin } = new URL(url);
  if (protocol !== 'https:') throw new Error(`Refusing to trust ${url}: sign-in origins must use https.`);
  return origin;
}
