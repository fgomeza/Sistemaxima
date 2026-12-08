import 'server-only';
import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { getSession } from './session';

const headers = { 'Cache-Control': 'private, no-store' };

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers });
}

/**
 * GET handler for one screen's data (ADR 0002). Founders only: 401 without a session and 403 for
 * anyone else, so the client can send them to /login or /sin-acceso (the static shell does not
 * check). Query string and route params are validated with Zod; a `null` result is a 404.
 */
export function apiRoute<S extends z.ZodType, R>(schema: S, load: (input: z.infer<S>) => Promise<R | null>) {
  return async (request: NextRequest, context: { params: Promise<Record<string, string>> }) => {
    const session = await getSession();
    if (!session) return json({ error: 'Sin sesión.' }, 401);
    if (!session.isFounder) return json({ error: 'Sin acceso.' }, 403);

    const input = { ...Object.fromEntries(request.nextUrl.searchParams.entries()), ...(await context.params) };
    const parsed = schema.safeParse(input);
    if (!parsed.success) return json({ error: z.prettifyError(parsed.error) }, 400);

    try {
      const data = await load(parsed.data);
      return data === null ? json({ error: 'No encontrado.' }, 404) : json(data);
    } catch (error) {
      console.error(error);
      return json({ error: error instanceof Error ? error.message : 'Error del servidor.' }, 500);
    }
  };
}

/** Schemas shared by the API routes. */
export const noParams = z.object({});
export const idParam = z.object({ id: z.uuid() });
