import 'server-only';
import { todayInCostaRica } from '@/domain/dates';
import { listHolidays, listPayrollRates, listPeople } from '../queries/core';
import { getPayrollReport, getPolicy, listPayrollSettings } from '../queries/payroll';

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

// Calculadora de jornada (Fran's "Salarios Jornadas" sheet): the parameters in force today.
export async function getCalculatorView() {
  const today = todayInCostaRica();
  const { policy } = await getPolicy(today);
  return { today, policy };
}

export type PayrollView = Awaited<ReturnType<typeof getPayrollView>>;
export type HolidaysView = Awaited<ReturnType<typeof getHolidaysView>>;
export type RatesView = Awaited<ReturnType<typeof getRatesView>>;
export type PayrollSettingsView = Awaited<ReturnType<typeof getPayrollSettingsView>>;
export type CalculatorView = Awaited<ReturnType<typeof getCalculatorView>>;
