// Tabular form of the payroll report for CSV / Excel export (Q2.10). Generated on request and
// never stored.
import type { PayrollReport } from '@/domain/payroll/report';

export const EXPORT_COLUMNS = [
  'Persona',
  'Moneda',
  'Días',
  'Horas ordinarias',
  'Horas extra',
  'Horas nocturnas',
  'Horas feriado/descanso',
  'Salario ordinario',
  'Extras',
  'Feriados/descanso',
  'Bruto',
  'CCSS patronal',
  'CCSS obrera (absorbida)',
  'INS',
  'Aguinaldo del período',
  'Aguinaldo acumulado',
] as const;

export type ExportRow = (string | number)[];

export function reportToRows(report: PayrollReport): ExportRow[] {
  const rows: ExportRow[] = report.rows.map((r) => [
    r.personName,
    r.currency,
    r.days,
    r.ordinaryHours,
    r.overtimeHours,
    r.nightHours,
    r.doubleDayHours,
    r.ordinaryPay,
    r.overtimePay,
    r.doubleDayPay,
    r.grossPay,
    r.contributions.patronal,
    r.contributions.obrera,
    r.contributions.ins,
    r.aguinaldoPeriod,
    r.aguinaldoAccumulated,
  ]);
  for (const t of report.totals) {
    rows.push([
      'TOTAL',
      t.currency,
      '',
      '',
      '',
      '',
      '',
      t.ordinaryPay,
      t.overtimePay,
      t.doubleDayPay,
      t.grossPay,
      t.contributions.patronal,
      t.contributions.obrera,
      t.contributions.ins,
      t.aguinaldoPeriod,
      t.aguinaldoAccumulated,
    ]);
  }
  return rows;
}

function csvCell(v: string | number): string {
  const s = String(v);
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** CSV with BOM so Excel opens the accents correctly. */
export function reportToCsv(report: PayrollReport): string {
  const lines = [EXPORT_COLUMNS.map(csvCell).join(','), ...reportToRows(report).map((r) => r.map(csvCell).join(','))];
  return `﻿${lines.join('\r\n')}\r\n`;
}
