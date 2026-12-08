'use client';
import { Alert, Badge, Card, CardTitle, EmptyState, PageHeader } from '@/components/ui/card';
import { QueryView } from '@/components/ui/query-view';
import { todayInCostaRica } from '@/domain/dates';
import { useView, views } from '@/hooks/queries';
import { formatDate, formatPct } from '@/lib/format';
import { deletePayrollRate } from '@/server/actions/settings';
import { DeleteButton } from '../delete-button';
import { RateForm } from './rate-form';

const PAYER_LABEL: Record<string, string> = { patronal: 'CCSS patronal', obrera: 'CCSS obrera (absorbida)', ins: 'INS' };

// Q2.9: dated rates loaded by the accountant; never hard-coded.
export function RatesScreen() {
  const query = useView(views.rates());
  return (
    <>
      <PageHeader title="Tasas de cargas sociales" description="La empresa absorbe la parte obrera (DR-023). Un cambio de tasa se registra con una fecha nueva, sin borrar la anterior." />
      <div className="space-y-6">
        <Alert>Las tasas las carga o confirma la contadora. Para cambiar una tasa, pon fecha final a la vigente y agrega la nueva.</Alert>
        <RateForm />
        <Card>
          <CardTitle>Tasas</CardTitle>
          <QueryView query={query} header={false}>
            {({ rates }) => {
              const today = todayInCostaRica();
              return rates.length === 0 ? (
                <EmptyState>No hay tasas cargadas: el reporte muestra las cargas en cero.</EmptyState>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {rates.map((r) => {
                    const current = r.effective_from <= today && (!r.effective_to || r.effective_to >= today);
                    return (
                      <li key={r.id} className="flex items-center justify-between gap-3 py-2">
                        <span>
                          <span className="font-medium">{r.name}</span> · {formatPct(Number(r.rate_pct))}
                          <span className="block text-sm text-slate-600">
                            {PAYER_LABEL[r.payer]} · {formatDate(r.effective_from)} → {r.effective_to ? formatDate(r.effective_to) : 'sin fecha final'}
                          </span>
                        </span>
                        <span className="flex items-center gap-2">
                          {current && <Badge tone="green">Vigente</Badge>}
                          <DeleteButton action={deletePayrollRate.bind(null, r.id)} label={`Borrar ${r.name}`} />
                        </span>
                      </li>
                    );
                  })}
                </ul>
              );
            }}
          </QueryView>
        </Card>
      </div>
    </>
  );
}
