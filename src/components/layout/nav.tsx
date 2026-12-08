'use client';
import { Briefcase, Building2, Clock, Home, Menu, Settings, Users, Wallet, Contact } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { usePrefetchSection } from '@/hooks/queries';
import { cn } from '@/lib/utils';

const main = [
  { href: '/', label: 'Inicio', icon: Home },
  { href: '/horas', label: 'Horas', icon: Clock },
  { href: '/trabajos', label: 'Trabajos', icon: Briefcase },
  { href: '/planilla', label: 'Planilla', icon: Wallet },
];
const more = [
  { href: '/clientes', label: 'Clientes', icon: Contact },
  { href: '/personas', label: 'Personas', icon: Users },
  { href: '/empresa', label: 'Empresa', icon: Building2 },
  { href: '/configuracion', label: 'Configuración', icon: Settings },
];

function isActive(path: string, href: string) {
  return href === '/' ? path === '/' : path === href || path.startsWith(`${href}/`);
}

export function SideNav() {
  const path = usePathname();
  const prefetch = usePrefetchSection();
  return (
    <nav aria-label="Principal" className="hidden w-56 shrink-0 flex-col gap-1 border-r border-slate-200 bg-white p-3 md:flex">
      {[...main, ...more].map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          {...prefetch(href)}
          className={cn(
            'flex items-center gap-3 rounded-lg px-3 py-2 text-slate-700 hover:bg-slate-100',
            isActive(path, href) && 'bg-brand-50 font-semibold text-brand-800',
          )}
        >
          <Icon className="size-5" aria-hidden />
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function BottomNav() {
  const path = usePathname();
  // The panel stays open only on the page where it was opened, so any navigation closes it
  // without an effect.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === path;
  const close = () => setOpenOn(null);
  const moreActive = open || more.some((m) => isActive(path, m.href));
  const prefetch = usePrefetchSection();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenOn(null);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div className="md:hidden">
      {open && (
        <>
          <div data-testid="more-backdrop" className="fixed inset-0 z-20 bg-slate-900/30" onClick={close} aria-hidden />
          <nav
            id="more-menu"
            aria-label="Más opciones"
            className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 rounded-t-2xl border-t border-slate-200 bg-white p-2 shadow-lg"
          >
            <ul>
              {more.map(({ href, label, icon: Icon }) => (
                <li key={href}>
                  <Link
                    href={href}
                    {...prefetch(href)}
                    onClick={close}
                    className={cn(
                      'flex items-center gap-3 rounded-lg px-4 py-3 text-lg text-slate-800 hover:bg-slate-100',
                      isActive(path, href) && 'bg-brand-50 font-semibold text-brand-800',
                    )}
                  >
                    <Icon className="size-5" aria-hidden />
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </>
      )}
      <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-30 grid h-16 grid-cols-5 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] box-content">
        {main.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            {...prefetch(href)}
            className={cn('flex flex-col items-center justify-center gap-0.5 text-xs text-slate-600', isActive(path, href) && 'font-semibold text-brand-700')}
          >
            <Icon className="size-6" aria-hidden />
            {label}
          </Link>
        ))}
        <button
          type="button"
          aria-expanded={open}
          aria-controls="more-menu"
          onClick={() => setOpenOn(open ? null : path)}
          className={cn('flex flex-col items-center justify-center gap-0.5 text-xs text-slate-600', moreActive && 'font-semibold text-brand-700')}
        >
          <Menu className="size-6" aria-hidden />
          Más
        </button>
      </nav>
    </div>
  );
}
