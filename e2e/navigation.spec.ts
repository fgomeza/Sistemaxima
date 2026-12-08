import { expect, test, type Page, type Request } from '@playwright/test';

// Going back to a screen already visited must not wait on the server (ADR 0002,
// docs/guias/navegacion-rapida-nextjs.md). Every request for a page's RSC payload is delayed to
// stand in for Netlify + Supabase latency, so the result does not depend on this machine.
// Run with `npm run test:nav` (projects: dev = `next dev`, prod = `next build && next start`).

const SERVER_LATENCY_MS = 1500;
const INSTANT_MS = 500;

const API: Record<string, unknown> = {
  '/api/session': { personName: 'Fran', email: null },
  '/api/trabajos': { jobs: [] },
  '/api/personas': { people: [], employments: [] },
  '/api/clientes': { clients: [] },
};

const isRsc = (r: Request) => r.headers()['rsc'] === '1' || new URL(r.url()).searchParams.has('_rsc');

/** Mocked /api, delayed page payloads, and a log of every page payload request. */
async function mockServer(page: Page) {
  await page.route('**/api/**', (route) => {
    const body = API[new URL(route.request().url()).pathname];
    return body ? route.fulfill({ json: body }) : route.fulfill({ status: 404, json: { error: 'No encontrado.' } });
  });
  await page.route(
    (url) => !url.pathname.startsWith('/api/') && !url.pathname.startsWith('/_next/static'),
    async (route) => {
      if (isRsc(route.request())) await new Promise((r) => setTimeout(r, SERVER_LATENCY_MS));
      await route.fallback();
    },
  );
  const requested: string[] = [];
  page.on('request', (r) => {
    if (isRsc(r)) requested.push(new URL(r.url()).pathname);
  });
  return requested;
}

const nav = (page: Page) => page.getByRole('navigation', { name: 'Principal' });
const heading = (page: Page, label: string) => page.getByRole('heading', { level: 1, name: label });

async function open(page: Page, label: string) {
  await nav(page).getByRole('link', { name: label, exact: true }).click();
  await expect(heading(page, label)).toBeVisible({ timeout: 60_000 });
}

/** Clicks `label` again and checks it shows at once, with no request for `path`. */
async function expectInstantReturn(page: Page, requested: string[], label: string, path: string) {
  // Self-check: the test does see page payload requests (navigations in dev, prefetches in
  // production), so an empty list below means none was made, not that none was noticed.
  expect(requested.length, 'no page payload request was observed at all').toBeGreaterThan(0);
  const before = requested.length;
  const started = Date.now();
  await nav(page).getByRole('link', { name: label, exact: true }).click();
  await expect(heading(page, label)).toBeVisible({ timeout: 10_000 });
  const elapsed = Date.now() - started;
  expect(requested.slice(before).filter((p) => p === path), `asked the server for ${path} again`).toEqual([]);
  expect(elapsed, `took ${elapsed} ms to show ${label} again`).toBeLessThan(INSTANT_MS);
}

test('a screen visited by clicking opens again without a server round trip', async ({ page }) => {
  const requested = await mockServer(page);
  await page.goto('/trabajos');
  await expect(heading(page, 'Trabajos')).toBeVisible({ timeout: 60_000 });
  await open(page, 'Personas');
  await open(page, 'Clientes');
  await expectInstantReturn(page, requested, 'Personas', '/personas');
});

test('the screen the app was opened on opens again without a server round trip', async ({ page }, info) => {
  // `next dev` does not keep the page the browser loaded (hydrated) in the router cache, even with
  // staleTimes; only screens reached by clicking. That costs one request the first time you go back
  // to it, in development only. Production caches it (this test, project prod).
  test.skip(info.project.name === 'dev', 'Next dev does not cache the hydrated page');
  const requested = await mockServer(page);
  await page.goto('/trabajos');
  await expect(heading(page, 'Trabajos')).toBeVisible({ timeout: 60_000 });
  await open(page, 'Personas');
  await open(page, 'Clientes');
  await expectInstantReturn(page, requested, 'Trabajos', '/trabajos');
});
