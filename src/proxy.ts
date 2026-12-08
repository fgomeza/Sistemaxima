import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

const PUBLIC_PATHS = ['/login', '/auth'];

// Refreshes the Supabase session cookies and sends visitors without a session to /login.
// Authorization (founders only) is enforced by requireFounder() and by RLS.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return response;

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

  const path = request.nextUrl.pathname;
  const isPublic = PUBLIC_PATHS.some((p) => path === p || path.startsWith(`${p}/`));
  if (!signedIn && path.startsWith('/api/')) {
    // The client's fetch would follow a redirect and get the login page as data.
    return NextResponse.json({ error: 'Sin sesión.' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  }
  if (!signedIn && !isPublic) {
    const redirect = NextResponse.redirect(new URL('/login', request.url));
    for (const c of response.cookies.getAll()) redirect.cookies.set(c);
    return redirect;
  }
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|svg|ico|webmanifest|json)$).*)'],
};
