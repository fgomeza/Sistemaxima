'use client';
import { Briefcase, Building2, Clock, Home, Menu, Settings, Users, Wallet, Contact } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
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
  return (
    <nav aria-label="Principal" className="hidden w-56 shrink-0 flex-col gap-1 border-r border-slate-200 bg-white p-3 md:flex">
      {[...main, ...more].map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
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
  const moreActive = more.some((m) => isActive(path, m.href)) || path === '/mas';
  return (
    <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
      {main.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className={cn('flex flex-col items-center gap-0.5 py-2 text-xs text-slate-600', isActive(path, href) && 'font-semibold text-brand-700')}
        >
          <Icon className="size-6" aria-hidden />
          {label}
        </Link>
      ))}
      <Link href="/mas" className={cn('flex flex-col items-center gap-0.5 py-2 text-xs text-slate-600', moreActive && 'font-semibold text-brand-700')}>
        <Menu className="size-6" aria-hidden />
        Más
      </Link>
    </nav>
  );
}

export const moreLinks = more;
