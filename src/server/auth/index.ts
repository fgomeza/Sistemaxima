import 'server-only';
import { dbProvider } from '../provider';
import { neonAuth } from './neon';
import { supabaseAuth } from './supabase';
import type { AuthProvider } from './types';

export type { AuthProvider, AuthUser, LoginStatus } from './types';

/** The login provider chosen by DB_PROVIDER (ADR 0003). */
export function authProvider(): AuthProvider {
  switch (dbProvider()) {
    case 'supabase':
      return supabaseAuth;
    case 'neon':
      return neonAuth;
  }
}
