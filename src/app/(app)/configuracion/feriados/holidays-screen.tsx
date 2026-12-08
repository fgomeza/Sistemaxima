'use client';
import { Badge, Card, CardTitle, EmptyState, PageHeader } from '@/components/ui/card';
import { QueryView } from '@/components/ui/query-view';
import { useView, views } from '@/hooks/queries';
import { formatDate } from '@/lib/format';
import { deleteHoliday } from '@/server/actions/settings';
import { DeleteButton } from '../delete-button';
import { HolidayForm } from './holiday-form';

// Q2.6: loaded every year; some holidays move to Monday by law.
export function HolidaysScreen() {
  const query = useView(views.holidays());
  return (
    <>
      <PageHeader title="Feriados" description="Revisar la lista cada año: algunos feriados se trasladan al lunes por ley." />
      <div className="space-y-6">
        <HolidayForm />
        <Card>
          <CardTitle>Lista</CardTitle>
          <QueryView query={query} header={false}>
            {({ holidays }) =>
              holidays.length === 0 ? (
                <EmptyState>No hay feriados cargados.</EmptyState>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {holidays.map((h) => (
                    <li key={h.id} className="flex items-center justify-between gap-3 py-2">
                      <span>
                        <span className="font-medium">{formatDate(h.holiday_date)}</span> · {h.name}
                      </span>
                      <span className="flex items-center gap-2">
                        {h.is_mandatory_paid ? <Badge tone="green">Pago obligatorio</Badge> : <Badge>No obligatorio</Badge>}
                        <DeleteButton action={deleteHoliday.bind(null, h.id)} label={`Borrar ${h.name}`} />
                      </span>
                    </li>
                  ))}
                </ul>
              )
            }
          </QueryView>
        </Card>
      </div>
    </>
  );
}
