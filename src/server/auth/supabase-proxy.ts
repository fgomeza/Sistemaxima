import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import type { ProxySession } from './proxy';

// No 'server-only' here: this runs inside src/proxy.ts.

/** Refreshes the Supabase session cookies and reports whether the request is signed in. */
export async function supabaseProxySession(request: NextRequest): Promise<ProxySession> {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return { response, signedIn: false, configured: false };

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
      },
    },
  });

  let signedIn = false;
  try {
    // getClaims refreshes expired cookies and verifies the JWT locally (asymmetric signing keys),
    // saving the Auth round trip getUser makes on every navigation.
    const { data } = await supabase.auth.getClaims();
    signedIn = Boolean(data?.claims.sub);
  } catch {
    // Supabase unreachable: treat as signed out.
  }
  return { response, signedIn, configured: true };
}
