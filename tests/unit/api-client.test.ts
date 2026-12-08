import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiGet, navigation, NotFoundError, qs } from '@/lib/api-client';

const respond = (status: number, body: unknown) => vi.stubGlobal('fetch', vi.fn(async () => Response.json(body, { status })));

describe('apiGet (ADR 0002: the static shell relies on /api answers for access)', () => {
  let assign: ReturnType<typeof vi.fn<(url: string) => void>>;
  beforeEach(() => {
    assign = vi.fn<(url: string) => void>();
    vi.spyOn(navigation, 'assign').mockImplementation(assign);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('returns the JSON body', async () => {
    respond(200, { a: 1 });
    await expect(apiGet('/api/x')).resolves.toEqual({ a: 1 });
    expect(assign).not.toHaveBeenCalled();
  });

  it('sends a visitor without a session to /login', async () => {
    respond(401, { error: 'Sin sesión.' });
    await expect(apiGet('/api/x')).rejects.toBeInstanceOf(ApiError);
    expect(assign).toHaveBeenCalledWith('/login');
  });

  it('sends a non-founder to /sin-acceso', async () => {
    respond(403, { error: 'Sin acceso.' });
    await expect(apiGet('/api/x')).rejects.toBeInstanceOf(ApiError);
    expect(assign).toHaveBeenCalledWith('/sin-acceso');
  });

  it('throws NotFoundError on 404 and the server message otherwise', async () => {
    respond(404, { error: 'No encontrado.' });
    await expect(apiGet('/api/x')).rejects.toBeInstanceOf(NotFoundError);
    respond(500, { error: 'boom' });
    await expect(apiGet('/api/x')).rejects.toMatchObject({ status: 500, message: 'boom' });
  });
});

describe('qs', () => {
  it('keeps only the values that are set', () => {
    expect(qs({ a: '1', b: '', c: undefined, d: null })).toBe('?a=1');
    expect(qs({ a: undefined })).toBe('');
  });
});
