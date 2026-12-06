import { LogOut } from 'lucide-react';
import Link from 'next/link';
import { BottomNav, SideNav } from '@/components/layout/nav';
import { signOut } from '@/server/actions/auth';
import { requireFounder } from '@/server/session';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await requireFounder();
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4">
        <Link href="/" className="text-lg font-bold text-brand-700">
          Sistemaxima
        </Link>
        <div className="flex items-center gap-3 text-sm text-slate-600">
          <span className="hidden sm:inline">{session.personName ?? session.email}</span>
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
  );
}
