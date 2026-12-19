import type { NextRequest, NextResponse } from 'next/server';
import { dbProvider } from '../provider';
import { neonProxySession } from './neon-proxy';
import { supabaseProxySession } from './supabase-proxy';

// No 'server-only' here: this runs inside src/proxy.ts.

export interface ProxySession {
  /** The response to continue with; it carries any refreshed session cookies. */
  response: NextResponse;
  signedIn: boolean;
  /** False when the provider's URL or key is missing: the proxy then lets the request through. */
  configured: boolean;
}

/** The provider's session refresh for src/proxy.ts (ADR 0003). */
export function proxySession(request: NextRequest): Promise<ProxySession> {
  switch (dbProvider()) {
    case 'supabase':
      return supabaseProxySession(request);
    case 'neon':
      return neonProxySession(request);
  }
}
