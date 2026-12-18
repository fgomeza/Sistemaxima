import { NextResponse, type NextRequest } from 'next/server';
import { proxySession } from '@/server/auth/proxy';

const PUBLIC_PATHS = ['/login', '/auth'];

// Refreshes the session cookies (through the provider seam, ADR 0003) and sends visitors without a
// session to /login. Authorization (founders only) is enforced by requireFounder() and by RLS.
export async function proxy(request: NextRequest) {
  const { response, signedIn, configured } = await proxySession(request);
  if (!configured) return response;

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
