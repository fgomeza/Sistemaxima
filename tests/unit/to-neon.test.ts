import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { toNeon } from '../../scripts/db/lib/to-neon.mts';

// ADR 0003: supabase/migrations is the single source; toNeon rewrites the few Supabase-only names.
const dir = path.resolve(__dirname, '../../supabase/migrations');
const migrations = readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();

describe('toNeon: Supabase migrations on Neon (ADR 0003)', () => {
  it('points auth foreign keys at the Neon Auth user table', () => {
    expect(toNeon('auth_user_id uuid references auth.users (id) on delete cascade')).toBe(
      'auth_user_id uuid references neon_auth."user" (id) on delete cascade',
    );
  });

  it('renames the anon role to anonymous in statements, not in comments', () => {
    const sql = '-- `anon` gets nothing.\nrevoke all on public.people from anon;\nrevoke execute on function f() from public, anon;';
    expect(toNeon(sql)).toBe(
      '-- `anon` gets nothing.\nrevoke all on public.people from anonymous;\nrevoke execute on function f() from public, anonymous;',
    );
  });

  it('leaves auth.uid() alone: Neon has it too (pg_session_jwt)', () => {
    expect(toNeon('using (auth_user_id = (select auth.uid()))')).toBe('using (auth_user_id = (select auth.uid()))');
  });

  it('rejects Supabase-only schemas it cannot translate', () => {
    expect(() => toNeon("insert into storage.buckets (id) values ('x');")).toThrow(/storage\./);
    expect(() => toNeon('select auth.jwt_role();')).toThrow(/auth\.jwt_role/);
  });

  it.each(migrations)('%s converts with no Supabase-only names left', (file) => {
    const out = toNeon(readFileSync(path.join(dir, file), 'utf8'));
    const statements = out.replace(/--.*$/gm, '');
    expect(statements).not.toMatch(/\bauth\.users\b/);
    expect(statements).not.toMatch(/\banon\b/);
  });
});
