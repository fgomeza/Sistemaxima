import { Briefcase, Building2, Clock, Contact, FileText, Home, Settings, Users, Wallet } from 'lucide-react';

// The app's main sections: the nav shows them and the app shell preloads them all at startup,
// so the two lists can't drift apart. Plain module: shared by client components and tests.

export const MAIN_SECTIONS = [
  { href: '/', label: 'Inicio', icon: Home },
  { href: '/horas', label: 'Horas', icon: Clock },
  { href: '/trabajos', label: 'Trabajos', icon: Briefcase },
  { href: '/planilla', label: 'Planilla', icon: Wallet },
] as const;

export const MORE_SECTIONS = [
  { href: '/cotizaciones', label: 'Cotizaciones', icon: FileText },
  { href: '/clientes', label: 'Clientes', icon: Contact },
  { href: '/personas', label: 'Personas', icon: Users },
  { href: '/empresa', label: 'Empresa', icon: Building2 },
  { href: '/configuracion', label: 'Configuración', icon: Settings },
] as const;

export const SECTION_HREFS: readonly string[] = [...MAIN_SECTIONS, ...MORE_SECTIONS].map((s) => s.href);
