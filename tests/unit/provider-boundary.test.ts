import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// ADR 0003: the database provider (Supabase or Neon) is chosen by DB_PROVIDER. Only the two seams
// may import a provider SDK, so switching never touches screens, views, queries or actions.
// Allowed: src/server/db/{supabase,neon}*.ts and src/server/auth/{supabase,neon}*.ts.

const PROVIDER_SDK = /from\s+['"](@supabase\/[^'"]+|@neon\/[^'"]+|@neondatabase\/[^'"]+)['"]/g;
const SEAM_FILE = /^src\/server\/(db|auth)\/(supabase|neon)[\w-]*\.ts$/;

export function findProviderImports(sources: Map<string, string>): string[] {
  const out: string[] = [];
  for (const [file, source] of sources) {
    if (SEAM_FILE.test(file)) continue;
    for (const match of source.matchAll(PROVIDER_SDK)) out.push(`${file} → ${match[1]}`);
  }
  return out;
}

function readSrc(): Map<string, string> {
  const root = path.resolve(__dirname, '../..');
  const sources = new Map<string, string>();
  const walk = (dir: string) => {
    for (const entry of readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const rel = path.posix.join(dir, entry.name);
      if (entry.isDirectory()) walk(rel);
      else if (/\.tsx?$/.test(entry.name)) sources.set(rel, readFileSync(path.join(root, rel), 'utf8'));
    }
  };
  walk('src');
  return sources;
}

describe('provider seams (ADR 0003)', () => {
  it('no file outside src/server/db and src/server/auth imports a provider SDK', () => {
    expect(
      findProviderImports(readSrc()),
      'Go through dataClient() (src/server/db) or authProvider() (src/server/auth) instead.',
    ).toEqual([]);
  });

  it('flags provider imports outside the seams, including type-only ones', () => {
    const fixtures = new Map([
      ['src/server/db/supabase.ts', "import { createServerClient } from '@supabase/ssr';"],
      ['src/server/auth/neon.ts', "import { createNeonAuth } from '@neon/auth/next/server';"],
      ['src/proxy.ts', "import { createServerClient } from '@supabase/ssr';"],
      ['src/app/auth/confirm/route.ts', "import type { EmailOtpType } from '@supabase/supabase-js';"],
      ['src/server/session.ts', "import { createClient } from './db';"],
      ['src/server/queries/auth.ts', "import { neon } from '@neondatabase/serverless';"],
    ]);
    expect(findProviderImports(fixtures)).toEqual([
      'src/proxy.ts → @supabase/ssr',
      'src/app/auth/confirm/route.ts → @supabase/supabase-js',
      'src/server/queries/auth.ts → @neondatabase/serverless',
    ]);
  });
});
