// Client side of the screen API (ADR 0002). Plain module: usable from client components and tests.

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export class NotFoundError extends ApiError {
  constructor(message = 'No encontrado.') {
    super(404, message);
    this.name = 'NotFoundError';
  }
}

/** Where to send the browser for an auth failure; swappable in tests. */
export const navigation = {
  assign: (url: string) => window.location.assign(url),
};

/**
 * GET JSON from /api. Without a session it goes to /login and without founder access to
 * /sin-acceso: the static shell relies on these answers instead of checking on the server.
 */
export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(path, { headers: { Accept: 'application/json' }, cache: 'no-store' });
  if (res.ok) return (await res.json()) as T;
  const body = (await res.json().catch(() => null)) as { error?: string } | null;
  const message = body?.error ?? `Error ${res.status}`;
  if (res.status === 401) navigation.assign('/login');
  if (res.status === 403) navigation.assign('/sin-acceso');
  if (res.status === 404) throw new NotFoundError(message);
  throw new ApiError(res.status, message);
}

/** Query string from the values that are set. */
export function qs(params: Record<string, string | null | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) sp.set(k, v);
  const s = sp.toString();
  return s ? `?${s}` : '';
}
