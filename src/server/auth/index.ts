import 'server-only';
import { dbProvider, notYetAvailable } from '../provider';
import { supabaseAuth } from './supabase';
import type { AuthProvider } from './types';

export type { AuthProvider, AuthUser, LoginStatus } from './types';

/** The login provider chosen by DB_PROVIDER (ADR 0003). */
export function authProvider(): AuthProvider {
  switch (dbProvider()) {
    case 'supabase':
      return supabaseAuth;
    case 'neon':
      return notYetAvailable('Sign-in');
  }
}
