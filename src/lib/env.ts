// Public configuration, safe for the browser bundle.

/** The app's own address, for links in messages and emails. */
export function siteUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
}

export function publicEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (see .env.example).');
  }
  // A hosted project over http:// answers with a 301, and auth POSTs are lost on the redirect.
  const { protocol, hostname } = new URL(url);
  const local = hostname === 'localhost' || hostname === '127.0.0.1';
  if (protocol !== 'https:' && !local) {
    throw new Error(`NEXT_PUBLIC_SUPABASE_URL must use https:// (got ${url}).`);
  }
  return { url, key, siteUrl: siteUrl() };
}
