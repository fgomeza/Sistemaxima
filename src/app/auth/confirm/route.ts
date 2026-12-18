import { NextResponse, type NextRequest } from 'next/server';
import { authProvider } from '@/server/auth';

// Link from the login and invite emails (see AuthProvider.confirmLink).
export async function GET(request: NextRequest) {
  if (await authProvider().confirmLink(request.nextUrl.searchParams)) {
    return NextResponse.redirect(new URL('/', request.url));
  }
  return NextResponse.redirect(new URL('/login?error=link', request.url));
}
