import ExcelJS from 'exceljs';
import type { NextRequest } from 'next/server';
import { EXPORT_COLUMNS, reportToCsv, reportToRows } from '@/lib/payroll-export';
import { getPayrollReport } from '@/server/queries/payroll';
import { reportPeriod } from '@/lib/report-period';

// Q2.10: export on request, never stored.
export async function GET(request: NextRequest) {
  const sp = Object.fromEntries(request.nextUrl.searchParams.entries());
  const period = reportPeriod(sp);
  const report = await getPayrollReport(period);
  const base = `planilla_${period.from}_${period.to}`;

  if (sp.formato === 'csv') {
    return new Response(reportToCsv(report), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${base}.csv"`,
        'Cache-Control': 'no-store',
      },
    });
  }

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Planilla');
  ws.addRow([`Reporte de planilla informativo · ${period.from} a ${period.to} · aguinaldo desde ${report.aguinaldoFrom}`]);
  ws.addRow([]);
  const header = ws.addRow([...EXPORT_COLUMNS]);
  header.font = { bold: true };
  for (const r of reportToRows(report)) {
    const row = ws.addRow(r);
    if (r[0] === 'TOTAL') row.font = { bold: true };
  }
  ws.columns.forEach((c, i) => {
    c.width = i === 0 ? 28 : 14;
    if (i >= 7) c.numFmt = '#,##0.00';
  });

  const detail = wb.addWorksheet('Turnos');
  const dh = detail.addRow(['Persona', 'Fecha', 'Entrada', 'Salida', 'Descanso (min)', 'Jornada', 'Horas', 'Extra', 'Nocturnas', 'Feriado/descanso', 'Bruto', 'Moneda']);
  dh.font = { bold: true };
  for (const row of report.rows) {
    for (const p of row.entries) {
      detail.addRow([
        row.personName,
        p.entry.workDate,
        p.entry.startTime?.slice(0, 5) ?? '',
        p.entry.endTime?.slice(0, 5) ?? '',
        p.entry.breakMinutes,
        p.pay.shift.jornada,
        Math.round((p.pay.shift.workedMinutes / 60) * 100) / 100,
        Math.round((p.pay.shift.overtimeMinutes / 60) * 100) / 100,
        Math.round((p.pay.shift.nightMinutes / 60) * 100) / 100,
        Math.round((p.pay.doubleDayMinutes / 60) * 100) / 100,
        Math.round(p.pay.grossPay * 100) / 100,
        p.currency,
      ]);
    }
  }
  detail.columns.forEach((c, i) => (c.width = i === 0 ? 28 : 12));

  const buffer = await wb.xlsx.writeBuffer();
  return new Response(buffer as ArrayBuffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${base}.xlsx"`,
      'Cache-Control': 'no-store',
    },
  });
}
