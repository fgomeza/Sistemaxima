import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

vi.mock('server-only', () => ({}));
const session = vi.hoisted(() => ({ value: null as null | { isFounder: boolean } }));
vi.mock('@/server/session', () => ({ getSession: async () => session.value }));

const { apiRoute, idParam } = await import('@/server/api');

const ID = '3f1c2a4e-8b7d-4c6e-9a1b-2d3e4f5a6b7c';
const call = (handler: ReturnType<typeof apiRoute>, url: string, params: Record<string, string> = {}) =>
  handler(new NextRequest(`http://localhost${url}`), { params: Promise.resolve(params) });

describe('apiRoute: founder-only screen data (ADR 0002)', () => {
  beforeEach(() => {
    session.value = { isFounder: true };
  });

  it('answers 401 without a session and never loads data', async () => {
    session.value = null;
    const load = vi.fn();
    const res = await call(apiRoute(z.object({}), load), '/api/x');
    expect(res.status).toBe(401);
    expect(load).not.toHaveBeenCalled();
  });

  it('answers 403 to a signed-in non-founder (workers never see company data)', async () => {
    session.value = { isFounder: false };
    const load = vi.fn();
    const res = await call(apiRoute(z.object({}), load), '/api/x');
    expect(res.status).toBe(403);
    expect(load).not.toHaveBeenCalled();
  });

  it('validates query string and route params with Zod', async () => {
    const load = vi.fn(async () => ({}));
    const res = await call(apiRoute(idParam, load), '/api/x/nope', { id: 'nope' });
    expect(res.status).toBe(400);
    expect(load).not.toHaveBeenCalled();
  });

  it('passes the parsed input, answers JSON and is never cached', async () => {
    const load = vi.fn(async (input: { id: string; q?: string }) => ({ got: input }));
    const res = await call(apiRoute(idParam.extend({ q: z.string().optional() }), load), `/api/x/${ID}?q=hola`, { id: ID });
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('private, no-store');
    expect(await res.json()).toEqual({ got: { id: ID, q: 'hola' } });
  });

  it('answers 404 when the view returns null', async () => {
    const res = await call(apiRoute(idParam, async () => null), `/api/x/${ID}`, { id: ID });
    expect(res.status).toBe(404);
  });

  it('answers 500 with the message when the view throws', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await call(
      apiRoute(z.object({}), async () => {
        throw new Error('boom');
      }),
      '/api/x',
    );
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: 'boom' });
  });
});
