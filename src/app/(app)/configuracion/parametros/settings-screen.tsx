'use client';
import { Alert, Card, CardTitle, PageHeader } from '@/components/ui/card';
import { QueryView } from '@/components/ui/query-view';
import { useView, views } from '@/hooks/queries';
import { formatDate, formatTimeRange } from '@/lib/format';
import { SettingsForm } from './settings-form';
import { useTimeFormat } from '@/hooks/use-time-format';

export function PayrollSettingsScreen() {
  const timeFormat = useTimeFormat();
  const query = useView(views.payrollSettings());
  return (
    <>
      <PageHeader title="Parámetros de jornada" description="Valores del Código de Trabajo usados para clasificar turnos y calcular recargos." />
      <div className="space-y-6">
        <Alert>
          Pendiente de validar con la contadora: las extras en feriado (×3).
        </Alert>
        <QueryView query={query} header={false}>
          {({ rows }) => (
            <>
              {/* The form's defaults come from the latest version, so it waits for the data. */}
              <SettingsForm latest={rows[0]} />
              <Card>
                <CardTitle>Historial</CardTitle>
                <ul className="divide-y divide-slate-100 text-sm">
                  {rows.map((r) => (
                    <li key={r.id} className="py-2">
                      Desde {formatDate(r.effective_from)}: nocturno {formatTimeRange(r.night_start, r.night_end, timeFormat)}, límites {Number(r.daily_limit_diurna_hours)}/{Number(r.daily_limit_mixta_hours)}/{Number(r.daily_limit_nocturna_hours)} h, extras ×{Number(r.overtime_multiplier)}, feriado ×{Number(r.holiday_multiplier)}, extra en feriado ×{Number(r.holiday_overtime_multiplier)}, hora ordinaria por {r.hourly_rate_basis}.
                      {r.notes && <span className="block text-slate-500">{r.notes}</span>}
                    </li>
                  ))}
                </ul>
              </Card>
            </>
          )}
        </QueryView>
      </div>
    </>
  );
}
