import Link from 'next/link';
import { LinkButton } from '@/components/ui/button';
import { Badge, EmptyState, PageHeader } from '@/components/ui/card';
import { todayInCostaRica } from '@/domain/dates';
import type { Currency } from '@/domain/money';
import { formatMoney } from '@/lib/format';
import { listEmployments, listPeople } from '@/server/queries/core';

export const metadata = { title: 'Personas' };

// S-013
export default async function PeoplePage() {
  const [people, employments] = await Promise.all([listPeople(), listEmployments()]);
  const today = todayInCostaRica();
  const current = new Map(
    employments
      .filter((e) => e.start_date <= today && (!e.end_date || e.end_date >= today))
      .map((e) => [e.person_id, e]),
  );
  return (
    <>
      <PageHeader title="Personas" description="Socios y trabajadores, con su contratación vigente." actions={<LinkButton href="/personas/nueva">Nueva persona</LinkButton>} />
      {people.length === 0 ? (
        <EmptyState>No hay personas registradas.</EmptyState>
      ) : (
        <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {people.map((p) => {
            const emp = current.get(p.id);
            return (
              <li key={p.id}>
                <Link href={`/personas/${p.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50">
                  <span>
                    <span className="font-medium">{p.full_name}</span>
                    {!p.is_active && <Badge className="ml-2">Inactiva</Badge>}
                    {p.auth_user_id && <Badge tone="blue" className="ml-2">Con acceso</Badge>}
                  </span>
                  <span className="text-right text-sm text-slate-600">
                    {emp ? `${formatMoney(Number(emp.daily_rate), emp.currency as Currency)} / día` : 'Sin contratación vigente'}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
