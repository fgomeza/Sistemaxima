/**
 * Rewrites a migration written for Supabase so it runs on Neon (ADR 0003). The differences, found
 * in the phase 0 spike:
 * - Logins live in neon_auth."user" (id uuid), not auth.users.
 * - The anonymous Data API role is `anonymous`, not `anon`.
 * auth.uid() exists on both (Neon: pg_session_jwt) and is left as is.
 */

// Names that exist only on Supabase and have no Neon equivalent: fail instead of guessing.
const UNSUPPORTED = [/\bstorage\.\w+/, /\bauth\.(?!users\b|uid\(\))\w+/, /\bsupabase_\w+/];

export function toNeon(sql: string): string {
  const out = sql
    .split('\n')
    .map((line) => {
      const comment = line.indexOf('--');
      const code = comment === -1 ? line : line.slice(0, comment);
      const rest = comment === -1 ? '' : line.slice(comment);
      return code.replace(/\bauth\.users\b/g, 'neon_auth."user"').replace(/\banon\b/g, 'anonymous') + rest;
    })
    .join('\n');

  const statements = out.replace(/--.*$/gm, '');
  for (const re of UNSUPPORTED) {
    const match = statements.match(re);
    if (match) throw new Error(`toNeon: "${match[0]}" is Supabase-only and has no Neon equivalent. Rewrite the migration.`);
  }
  return out;
}
