import Link from 'next/link';
import { PageHeader } from '@/components/ui/card';

export const metadata = { title: 'Configuración' };

const items = [
  { href: '/configuracion/feriados', title: 'Feriados', text: 'Lista de feriados del año. Los de pago obligatorio trabajados se pagan dobles.' },
  { href: '/configuracion/cargas', title: 'Tasas de cargas sociales', text: 'CCSS patronal, obrera (que absorbe la empresa) e INS, con fechas de vigencia.' },
  { href: '/configuracion/parametros', title: 'Parámetros de jornada', text: 'Horario nocturno, límites de jornada y recargos. Los valida la contadora.' },
  { href: '/configuracion/preferencias', title: 'Mis preferencias', text: 'Formato de hora. Solo cambia lo que usted ve.' },
];

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Configuración" />
      <ul className="grid gap-3 sm:grid-cols-2">
        {items.map((i) => (
          <li key={i.href}>
            <Link href={i.href} className="block h-full rounded-xl border border-slate-200 bg-white p-4 hover:border-brand-600">
              <h2 className="font-semibold">{i.title}</h2>
              <p className="mt-1 text-sm text-slate-600">{i.text}</p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
