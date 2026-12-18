import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import nextConfig from '../../next.config';

// Next ≥ 15 keeps a visited page in the client router cache for staleTimes.dynamic seconds, 0 by
// default. That TTL applies to every screen behind (app)/loading.tsx and to every route in
// `next dev` (prefetching.md, "Automatic prefetch"). At 0, each click asks the server again,
// even for a screen already visited. Catalogo sets 600/600 for the same reason. End to end:
// `npm run test:nav`.
describe('client router cache (docs/guides/fast-navigation-nextjs.md)', () => {
  it('keeps visited screens for at least 5 minutes', () => {
    const stale = nextConfig.experimental?.staleTimes;
    expect(stale?.dynamic ?? 0, 'experimental.staleTimes.dynamic').toBeGreaterThanOrEqual(300);
    expect(stale?.static ?? 0, 'experimental.staleTimes.static').toBeGreaterThanOrEqual(300);
  });
});

// ADR 0002: the founder screens are static shells that load their data from /api. One cookie or
// session read in the (app) layout or a page makes every screen dynamic again, so each click
// waits on the server (the 1–2 s navigations this replaced). Data and access checks belong in
// src/server/views + src/app/api; pages only render a client screen.

const root = path.resolve(__dirname, '../..');
const appDir = path.join(root, 'src/app/(app)');

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)],
  );
}

const shellFiles = files(appDir).filter((f) => /\/(page|layout|loading)\.tsx$/.test(f));

const FORBIDDEN_IMPORTS = [/['"]@\/server\/(session|queries|views|db|auth|supabase)/, /['"]next\/headers['"]/, /['"]next\/server['"]/];
const FORBIDDEN_CODE = [/\bsearchParams\b/, /\bparams\s*[}:]/, /\bconnection\s*\(/, /\bawait\b/];

describe('(app) pages and layout stay static (ADR 0002)', () => {
  it('finds the shell files', () => {
    expect(shellFiles.length).toBeGreaterThan(10);
  });

  it.each(shellFiles.map((f) => [path.relative(root, f), f]))('%s reads no request data', (_, file) => {
    const source = readFileSync(file, 'utf8');
    for (const re of [...FORBIDDEN_IMPORTS, ...FORBIDDEN_CODE]) {
      expect(source, `${re} makes the route dynamic: move it to an /api route and a client screen`).not.toMatch(re);
    }
  });
});
