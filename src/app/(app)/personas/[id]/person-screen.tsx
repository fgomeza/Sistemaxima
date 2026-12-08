'use client';
import { useParams } from 'next/navigation';
import { Badge, Card, CardTitle, EmptyState, PageHeader } from '@/components/ui/card';
import { QueryView } from '@/components/ui/query-view';
import { todayInCostaRica } from '@/domain/dates';
import type { Currency } from '@/domain/money';
import { useView, views } from '@/hooks/queries';
import { formatDate, formatMoney, WEEKDAYS } from '@/lib/format';
import { updatePerson } from '@/server/actions/people';
import { PersonForm } from '../person-form';
import { AccessPanel } from './access-panel';
import { CloseEmploymentForm, EmploymentForm } from './employment-form';

// S-013
export function PersonScreen() {
  const { id } = useParams<{ id: string }>();
  const query = useView(views.person(id));
  return (
    <QueryView query={query}>
      {({ person, employments, role, inviteStatus }) => {
        const today = todayInCostaRica();
        return (
          <>
            <PageHeader title={person.full_name} />
            <div className="space-y-6">
              <PersonForm person={person} action={updatePerson.bind(null, id)} />

              <Card>
                <CardTitle>Contrataciones</CardTitle>
                <p className="mb-3 text-sm text-slate-600">
                  Un cambio de condiciones cierra la contratación vigente y abre otra. Todos ganan por día; &quot;mensual&quot; es la frecuencia de pago.
                </p>
                {employments.length === 0 ? (
                  <EmptyState>Sin contrataciones. Sin una contratación, sus horas no se pagan en el reporte.</EmptyState>
                ) : (
                  <ul className="mb-4 divide-y divide-slate-100">
                    {employments.map((e) => {
                      const current = e.start_date <= today && (!e.end_date || e.end_date >= today);
                      return (
                        <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                          <div>
                            <p className="font-medium">
                              {formatMoney(Number(e.daily_rate), e.currency as Currency)} / día · {Number(e.hours_per_day)} h/día · pago {e.pay_frequency}
                              {current && <Badge tone="green" className="ml-2">Vigente</Badge>}
                            </p>
                            <p className="text-sm text-slate-600">
                              {formatDate(e.start_date)} → {e.end_date ? formatDate(e.end_date) : 'sin fecha final'}
                              {' · '}
                              {e.ccss_insured ? 'CCSS' : 'sin CCSS'} · {e.ins_insured ? 'INS' : 'sin INS'}
                              {e.rest_weekday !== null && ` · descansa el ${WEEKDAYS[e.rest_weekday]}`}
                            </p>
                          </div>
                          {!e.end_date && <CloseEmploymentForm id={e.id} />}
                        </li>
                      );
                    })}
                  </ul>
                )}
                <EmploymentForm personId={id} />
              </Card>

              <AccessPanel
                personId={id}
                hasEmail={!!person.email}
                hasLogin={!!person.auth_user_id}
                role={role}
                invitePending={inviteStatus === 'pendiente'}
              />
            </div>
          </>
        );
      }}
    </QueryView>
  );
}
