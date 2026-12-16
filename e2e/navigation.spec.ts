import { devices, expect, test, type Page, type Request } from '@playwright/test';

// Navigation must not wait on the server: neither going back to a visited screen nor the first
// visit to a main screen (ADR 0002, docs/guides/fast-navigation-nextjs.md). Page payload (RSC)
// requests are delayed to stand in for Netlify + Supabase latency, so the result does not depend
// on this machine. Run with `npm run test:nav` (projects: dev = `next dev`, prod = build + start).

const SERVER_LATENCY_MS = 1500;
const INSTANT_MS = 500;

const API: Record<string, unknown> = {
  '/api/session': { personName: 'Fran', email: null },
  '/api/inicio': { personName: 'Fran', today: '2026-12-07', upcoming: [], todayEntries: [] },
  '/api/horas': { date: '2026-12-07', jobs: [], crews: {}, people: [], entries: [], policy: {}, holidays: [] },
  '/api/trabajos': { jobs: [] },
  '/api/planilla': {
    report: { from: '2026-12-01', to: '2026-12-31', aguinaldoFrom: '2025-12-01', rows: [], totals: [], unpricedEntries: [] },
    people: [],
  },
  '/api/cotizaciones': { quotes: [] },
  '/api/clientes': { clients: [] },
  '/api/personas': { people: [], employments: [] },
  '/api/empresa': { company: null },
};

/** Main sections: nav label, path and title on screen. */
const SECTIONS = [
  { label: 'Horas', path: '/horas', title: 'Registrar horas' },
  { label: 'Trabajos', path: '/trabajos', title: 'Trabajos' },
  { label: 'Planilla', path: '/planilla', title: 'Reporte de planilla' },
  { label: 'Cotizaciones', path: '/cotizaciones', title: 'Cotizaciones' },
  { label: 'Clientes', path: '/clientes', title: 'Clientes' },
  { label: 'Personas', path: '/personas', title: 'Personas' },
  { label: 'Empresa', path: '/empresa', title: 'Empresa' },
  { label: 'Configuración', path: '/configuracion', title: 'Configuración' },
];

const isRsc = (r: Request) => r.headers()['rsc'] === '1' || new URL(r.url()).searchParams.has('_rsc');
const isPrefetch = (r: Request) => Object.keys(r.headers()).some((h) => h.startsWith('next-router-prefetch') || h.startsWith('next-router-segment-prefetch'));
const pathOf = (r: Request) => new URL(r.url()).pathname;

interface Log {
  /** Page payload requests: [path, was it a prefetch]. */
  rsc: [string, boolean][];
  /** Paths of page content payloads (`rsc <path>`) and /api responses that finished. */
  finished: Set<string>;
  /** Paths of /api requests, in order. */
  api: string[];
}

/** Mocked /api, delayed page payloads (and /api, if asked), and a log of requests. */
async function mockServer(page: Page, { delayApi = false } = {}): Promise<Log> {
  const delay = () => new Promise((r) => setTimeout(r, SERVER_LATENCY_MS));
  await page.route('**/api/**', async (route) => {
    const body = API[pathOf(route.request())];
    if (delayApi) await delay();
    return body ? route.fulfill({ json: body }) : route.fulfill({ status: 404, json: { error: 'No encontrado.' } });
  });
  await page.route(
    (url) => !url.pathname.startsWith('/api/') && !url.pathname.startsWith('/_next/static'),
    async (route) => {
      if (isRsc(route.request())) await delay();
      await route.fallback();
    },
  );
  const log: Log = { rsc: [], finished: new Set(), api: [] };
  page.on('request', (r) => {
    if (isRsc(r)) log.rsc.push([pathOf(r), isPrefetch(r)]);
    else if (pathOf(r).startsWith('/api/')) log.api.push(pathOf(r));
  });
  page.on('requestfinished', (r) => {
    // The route tree alone (`/_tree`) is not the page: Next fetches it first, then the content.
    if (isRsc(r) && r.headers()['next-router-segment-prefetch'] !== '/_tree') log.finished.add(`rsc ${pathOf(r)}`);
    else if (pathOf(r).startsWith('/api/')) log.finished.add(pathOf(r));
  });
  return log;
}

const nav = (page: Page) => page.getByRole('navigation', { name: 'Principal' });
const heading = (page: Page, title: string) => page.getByRole('heading', { level: 1, name: title });

async function open(page: Page, label: string, title = label) {
  await nav(page).getByRole('link', { name: label, exact: true }).click();
  await expect(heading(page, title)).toBeVisible({ timeout: 60_000 });
}

/** After clicking: the screen, with its data, shows at once and its page was not requested. */
async function expectInstant(page: Page, log: Log, click: () => Promise<void>, path: string, title: string) {
  // Self-check: the test does see page payload requests (navigations in dev, prefetches in
  // production), so an empty list below means none was made, not that none was noticed.
  expect(log.rsc.length, 'no page payload request was observed at all').toBeGreaterThan(0);
  const before = log.rsc.length;
  const started = Date.now();
  await click();
  await expect(heading(page, title)).toBeVisible({ timeout: 10_000 });
  await expect(page.getByText('Cargando…'), `${path} showed the loading skeleton`).toHaveCount(0, { timeout: 10_000 });
  const elapsed = Date.now() - started;
  const navigations = log.rsc.slice(before).filter(([p, prefetch]) => p === path && !prefetch);
  expect(navigations, `asked the server for ${path} on click`).toEqual([]);
  expect(elapsed, `took ${elapsed} ms to show ${path}`).toBeLessThan(INSTANT_MS);
}

/**
 * After clicking a screen visited for the first time: it shows at once (its title, or its
 * skeleton while its data loads) and its page was not requested; then its data arrives.
 */
async function expectNavigatesInstantly(page: Page, log: Log, click: () => Promise<void>, path: string, title: string) {
  expect(log.rsc.length, 'no page payload request was observed at all').toBeGreaterThan(0);
  const before = log.rsc.length;
  const started = Date.now();
  await click();
  await page.waitForURL((url) => url.pathname === path, { timeout: 10_000 });
  await expect(heading(page, title).or(page.getByRole('status')).first()).toBeVisible({ timeout: 10_000 });
  const elapsed = Date.now() - started;
  const navigations = log.rsc.slice(before).filter(([p, prefetch]) => p === path && !prefetch);
  expect(navigations, `asked the server for ${path} on click`).toEqual([]);
  expect(elapsed, `took ${elapsed} ms to show ${path}`).toBeLessThan(INSTANT_MS);
  await expect(heading(page, title)).toBeVisible({ timeout: 10_000 });
}

const clickNav = (page: Page, label: string) => () => nav(page).getByRole('link', { name: label, exact: true }).click();

/**
 * Waits until every section's page content was preloaded. Next runs only a few prefetches at a
 * time, so with the delay this takes several seconds.
 */
async function waitForPreload(log: Log) {
  const expected = SECTIONS.map((s) => `rsc ${s.path}`);
  await expect
    .poll(() => expected.filter((e) => !log.finished.has(e)), { message: 'not preloaded', timeout: 60_000 })
    .toEqual([]);
}

test.describe('going back to a visited screen', () => {
  test('a screen visited by clicking opens again without a server round trip', async ({ page }) => {
    const log = await mockServer(page);
    await page.goto('/trabajos');
    await expect(heading(page, 'Trabajos')).toBeVisible({ timeout: 60_000 });
    await open(page, 'Personas');
    await open(page, 'Clientes');
    await expectInstant(page, log, clickNav(page, 'Personas'), '/personas', 'Personas');
  });

  test('the screen the app was opened on opens again without a server round trip', async ({ page }, info) => {
    // `next dev` does not keep the page the browser loaded (hydrated) in the router cache, even
    // with staleTimes; only screens reached by clicking. That costs one request the first time you
    // go back to it, in development only. Production caches it (this test, project prod).
    test.skip(info.project.name === 'dev', 'Next dev does not cache the hydrated page');
    const log = await mockServer(page);
    await page.goto('/trabajos');
    await expect(heading(page, 'Trabajos')).toBeVisible({ timeout: 60_000 });
    await open(page, 'Personas');
    await open(page, 'Clientes');
    await expectInstant(page, log, clickNav(page, 'Trabajos'), '/trabajos', 'Trabajos');
  });
});

test.describe('first visit to each main screen', () => {
  // Route prefetching exists only in production builds (Next docs: "Prefetching is only enabled
  // in production"); in `next dev` the first visit to a screen renders on the dev server.
  test.beforeEach(({}, info) => {
    test.skip(info.project.name === 'dev', 'Next prefetches only in production');
  });

  test('every main screen opens at once, with no server round trip; its data loads on the visit', async ({ page }) => {
    const log = await mockServer(page, { delayApi: true });
    await page.goto('/');
    await expect(heading(page, 'Hola, Fran')).toBeVisible({ timeout: 60_000 });
    await waitForPreload(log);
    expect(new Set(log.api), 'only the shell and the current screen load data at startup').toEqual(new Set(['/api/session', '/api/inicio']));
    for (const s of SECTIONS) {
      await expectNavigatesInstantly(page, log, clickNav(page, s.label), s.path, s.title);
    }
  });

  test.describe('on a phone', () => {
    // Pixel 7's screen and touch, not its browser type (the project already sets Chromium).
    const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices['Pixel 7'];
    test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch });

    test('a section inside the closed "Más" panel opens at once, with no round trip', async ({ page }) => {
      const log = await mockServer(page, { delayApi: true });
      await page.goto('/');
      await expect(heading(page, 'Hola, Fran')).toBeVisible({ timeout: 60_000 });
      await waitForPreload(log);
      expect(new Set(log.api), 'only the shell and the current screen load data at startup').toEqual(new Set(['/api/session', '/api/inicio']));
      await page.getByRole('button', { name: 'Más' }).click();
      await expectNavigatesInstantly(
        page,
        log,
        () => page.getByRole('navigation', { name: 'Más opciones' }).getByRole('link', { name: 'Personas' }).click(),
        '/personas',
        'Personas',
      );
    });
  });
});
