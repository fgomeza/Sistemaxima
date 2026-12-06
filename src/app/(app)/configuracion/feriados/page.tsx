import { Badge, Card, CardTitle, EmptyState, PageHeader } from '@/components/ui/card';
import { formatDate } from '@/lib/format';
import { deleteHoliday } from '@/server/actions/settings';
import { listHolidays } from '@/server/queries/core';
import { DeleteButton } from '../delete-button';
import { HolidayForm } from './holiday-form';

export const metadata = { title: 'Feriados' };

// Q2.6: loaded every year; some holidays move to Monday by law.
export default async function HolidaysPage() {
  const holidays = await listHolidays();
  return (
    <>
      <PageHeader title="Feriados" description="Revisar la lista cada año: algunos feriados se trasladan al lunes por ley." />
      <div className="space-y-6">
        <HolidayForm />
        <Card>
          <CardTitle>Lista</CardTitle>
          {holidays.length === 0 ? (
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
          )}
        </Card>
      </div>
    </>
  );
}
