import { z } from 'zod';

// No 'server-only': src/proxy.ts reads it too. It holds no secrets.

const providerSchema = z.enum(['supabase', 'neon']);
export type DbProvider = z.infer<typeof providerSchema>;

/**
 * Which backend holds the data and the logins (ADR 0003). Required, with no default: a missing or
 * misspelled value must fail loudly rather than quietly pick a database.
 */
export function dbProvider(): DbProvider {
  const parsed = providerSchema.safeParse(process.env.DB_PROVIDER);
  if (!parsed.success) {
    throw new Error(`DB_PROVIDER must be "supabase" or "neon" (got "${process.env.DB_PROVIDER ?? ''}"). See .env.example.`);
  }
  return parsed.data;
}
