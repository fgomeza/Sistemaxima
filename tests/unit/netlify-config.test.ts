import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/** Reads the subset of TOML netlify.toml uses: [sections] and key = "string" lines. */
function readToml(file: string): Record<string, Record<string, string>> {
  const out: Record<string, Record<string, string>> = {};
  let section = '';
  for (const raw of readFileSync(file, 'utf8').split('\n')) {
    const line = raw.trim();
    const header = /^\[([^\[\]]+)\]$/.exec(line);
    if (header) out[(section = header[1])] ??= {};
    const pair = /^([A-Za-z_][\w-]*)\s*=\s*"(.*)"$/.exec(line);
    if (pair && section) out[section][pair[1]] = pair[2].replace(/\\(["\\])/g, "$1");
  }
  return out;
}

const toml = readToml(path.resolve(import.meta.dirname, '../../netlify.toml'));
const env = (context: string) => ({ ...toml['build.environment'], ...toml[`context.${context}.environment`] });
const command = (context: string) => toml[`context.${context}`]?.command ?? toml.build.command;

// ADR 0003: the build migrates the database before building, production on its own branch and
// every other deploy on dev. NEXT_PUBLIC_DB_ENV drives the DEV badge.
describe('netlify.toml deploy contexts (ADR 0003)', () => {
  it('production migrates the production branch (--production) and shows no badge', () => {
    expect(command('production')).toMatch(/npm run check && npm run db:migrate -- --production && .*npm run build/);
    expect(env('production').NEXT_PUBLIC_DB_ENV).toBe('prod');
  });

  it.each(['deploy-preview', 'branch-deploy'])('%s migrates dev without --production and shows DEV', (context) => {
    expect(command(context)).toMatch(/npm run check && npm run db:migrate && /);
    expect(command(context)).not.toMatch(/--production/);
    expect(env(context).NEXT_PUBLIC_DB_ENV).toBe('dev');
    expect(env(context).DB_PROVIDER).toBe('neon');
  });

  it.each(['production', 'deploy-preview', 'branch-deploy'])('%s trusts its own URL for sign-in before building', (context) => {
    expect(command(context)).toMatch(/npm run db:trust-origin && .*npm run build/);
  });

  it.each(['deploy-preview', 'branch-deploy'])('%s links to its own URL in messages, not production', (context) => {
    expect(command(context)).toMatch(/NEXT_PUBLIC_SITE_URL="\$DEPLOY_PRIME_URL" npm run build/);
  });

  it.each(['production', 'deploy-preview', 'branch-deploy'])('%s runs on Neon (cutover after the phase 6 copy)', (context) => {
    expect(env(context).DB_PROVIDER).toBe('neon');
  });
});
