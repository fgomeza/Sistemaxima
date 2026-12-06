import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { publicEnv } from '@/lib/env';
import type { Database } from './database.types';

/** Client with the user's session: every query goes through RLS. */
export async function createClient() {
  // Read cookies first: it marks the route as dynamic before any configuration is needed.
  const store = await cookies();
  const { url, key } = publicEnv();
  return createServerClient<Database>(url, key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Called from a Server Component: the proxy refreshes the session cookies instead.
        }
      },
    },
  });
}

/**
 * Secret-key client: bypasses RLS. Only for Auth admin calls (inviting founders); never for
 * reading business data.
 */
export function createAdminClient() {
  const { url } = publicEnv();
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) throw new Error('Missing SUPABASE_SECRET_KEY');
  return createSupabaseClient<Database>(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
