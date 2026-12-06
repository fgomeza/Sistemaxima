// PR-007 aguinaldo: (ordinary + extraordinary salary from 1 Dec to 30 Nov) / 12 (Q2.8).
// The app accrues by work date, not by payment date (supuesto, see preguntas-y-supuestos).

/** First day of the aguinaldo period that contains `date`: 1 December of the same or previous year. */
export function aguinaldoPeriodStart(date: string): string {
  const year = Number(date.slice(0, 4));
  const month = Number(date.slice(5, 7));
  return month === 12 ? `${year}-12-01` : `${year - 1}-12-01`;
}

export function aguinaldoPeriodEnd(date: string): string {
  const start = aguinaldoPeriodStart(date);
  return `${Number(start.slice(0, 4)) + 1}-11-30`;
}

export function aguinaldoOf(gross: number): number {
  return gross / 12;
}
