import 'server-only';
import { listHolidays, listPayrollRates, listPeople } from '../queries/core';
import { getPayrollReport, listPayrollSettings } from '../queries/payroll';

// Informative payroll report (Q1.4). Not used to pay until it matches the CCSS payroll.
export async function getPayrollView(period: { from: string; to: string; personId?: string }) {
  const [report, people] = await Promise.all([getPayrollReport(period), listPeople()]);
  return { report, people: people.map((p) => ({ id: p.id, full_name: p.full_name })) };
}

// Q2.6, Q2.9: dated payroll parameters.
export async function getHolidaysView() {
  return { holidays: await listHolidays() };
}

export async function getRatesView() {
  return { rates: await listPayrollRates() };
}

export async function getPayrollSettingsView() {
  return { rows: await listPayrollSettings() };
}

export type PayrollView = Awaited<ReturnType<typeof getPayrollView>>;
export type HolidaysView = Awaited<ReturnType<typeof getHolidaysView>>;
export type RatesView = Awaited<ReturnType<typeof getRatesView>>;
export type PayrollSettingsView = Awaited<ReturnType<typeof getPayrollSettingsView>>;
