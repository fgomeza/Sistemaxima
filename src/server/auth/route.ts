import 'server-only';
import { dbProvider } from '../provider';
import { neonAuthServer } from './neon-server';

type Handler = (request: Request, context?: { params: Promise<{ path: string[] }> }) => Promise<Response>;
type Handlers = Record<'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH', Handler>;

const notFound: Handler = async () => new Response('Not found', { status: 404 });
const none: Handlers = { GET: notFound, POST: notFound, PUT: notFound, DELETE: notFound, PATCH: notFound };

/**
 * /api/auth/[...path] (ADR 0003): on Neon, the proxy to Neon Auth (sessions, sign-in for e2e).
 * Supabase talks to its own Auth, so the route does not exist there.
 */
export function authRouteHandlers(): Handlers {
  switch (dbProvider()) {
    case 'supabase':
      return none;
    case 'neon':
      return neonAuthServer().handler() as Handlers;
  }
}
