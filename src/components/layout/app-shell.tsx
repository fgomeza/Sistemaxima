'use client';
import { QueryClientProvider } from '@tanstack/react-query';
import { LogOut } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { usePreloadSections, useView, views } from '@/hooks/queries';
import { makeQueryClient } from '@/lib/query-client';
import { signOut } from '@/server/actions/auth';
import { EnvBadge } from './env-badge';
import { BottomNav, SideNav } from './nav';

/**
 * The static shell of every founder screen (ADR 0002). It reads no cookies, so screens are
 * prerendered and navigation needs no server round trip. Access is enforced by the proxy
 * (no session → /login) and by every /api route (not a founder → 403 → /sin-acceso).
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  // Per mount, not module-level: leaving the shell (signing out) drops every cached row.
  const [client] = useState(makeQueryClient);
  return (
    <QueryClientProvider client={client}>
      <Preloader />
      <div className="flex min-h-screen flex-col">
        <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4">
          <div className="flex items-center gap-2">
            <Link href="/" className="text-lg font-bold text-brand-700">
              Sistemaxima
            </Link>
            <EnvBadge />
          </div>
          <div className="flex items-center gap-3 text-sm text-slate-600">
            <SignedInAs />
            <form action={signOut}>
              <button type="submit" className="flex items-center gap-1 rounded-lg px-2 py-1 hover:bg-slate-100" aria-label="Salir">
                <LogOut className="size-4" aria-hidden />
                <span className="hidden sm:inline">Salir</span>
              </button>
            </form>
          </div>
        </header>
        <div className="flex flex-1">
          <SideNav />
          <main className="mx-auto w-full max-w-6xl flex-1 p-4 pb-24 md:pb-8">{children}</main>
        </div>
        <BottomNav />
      </div>
    </QueryClientProvider>
  );
}

function SignedInAs() {
  const { data } = useView(views.session());
  return <span className="hidden sm:inline">{data ? (data.personName ?? data.email) : ''}</span>;
}

/** Every main page ready before the first click. */
function Preloader() {
  usePreloadSections();
  return null;
}
