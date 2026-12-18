import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// ADR 0003: the seed is split so cloud branches get fictitious business rows without fake logins
// in the database; Neon branches create their logins through Neon Auth from logins.json.
const seedDir = path.resolve(__dirname, '../../supabase/seed');
const data = readFileSync(path.join(seedDir, 'data.sql'), 'utf8');
const auth = readFileSync(path.join(seedDir, 'auth.sql'), 'utf8');
const logins = JSON.parse(readFileSync(path.join(seedDir, 'logins.json'), 'utf8')) as {
  email: string;
  name: string;
  role: 'founder' | 'worker';
}[];

describe('seed split (ADR 0003)', () => {
  it('data.sql has no logins: no auth schema, no user_roles, no auth_user_id values', () => {
    const statements = data.replace(/--.*$/gm, '');
    expect(statements).not.toMatch(/\bauth\./);
    expect(statements).not.toMatch(/user_roles/);
    expect(statements).not.toMatch(/auth_user_id/);
  });

  it('auth.sql (local Supabase) creates the logins and links them to people by email', () => {
    expect(auth).toMatch(/insert into auth\.users/);
    expect(auth).toMatch(/insert into public\.user_roles/);
    expect(auth).toMatch(/update public\.people/);
  });

  it('logins.json lists the same fictitious logins, all on example.test (AGENTS.md: no real data)', () => {
    expect(logins.length).toBeGreaterThan(0);
    for (const login of logins) {
      expect(login.email).toMatch(/@example\.test$/);
      expect(auth).toContain(login.email);
      expect(data).toContain(login.email);
    }
    expect(logins.filter((l) => l.role === 'worker').length).toBeGreaterThan(0);
  });

  it('local Supabase loads data before auth', () => {
    const config = readFileSync(path.resolve(__dirname, '../../supabase/config.jsonc'), 'utf8');
    expect(config).toMatch(/"sql_paths":\s*\["\.\/seed\/data\.sql",\s*"\.\/seed\/auth\.sql"\]/);
  });
});
