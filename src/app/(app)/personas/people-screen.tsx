'use client';
import Link from 'next/link';
import { LinkButton } from '@/components/ui/button';
import { Badge, EmptyState, PageHeader } from '@/components/ui/card';
import { QueryView } from '@/components/ui/query-view';
import { todayInCostaRica } from '@/domain/dates';
import type { Currency } from '@/domain/money';
import { useView, views } from '@/hooks/queries';
import { formatMoney } from '@/lib/format';

// S-013
export function PeopleScreen() {
  const query = useView(views.people());
  return (
    <>
      <PageHeader title="Personas" description="Socios y trabajadores, con su contratación vigente." actions={<LinkButton href="/personas/nueva">Nueva persona</LinkButton>} />
      <QueryView query={query} header={false}>
        {({ people, employments }) => {
          const today = todayInCostaRica();
          const current = new Map(
            employments
              .filter((e) => e.start_date <= today && (!e.end_date || e.end_date >= today))
              .map((e) => [e.person_id, e]),
          );
          return people.length === 0 ? (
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
          );
        }}
      </QueryView>
    </>
  );
}
