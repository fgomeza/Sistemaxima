import 'server-only';
import { addDays, parseTime } from '@/domain/dates';
import type { Currency } from '@/domain/money';
import { aguinaldoPeriodStart } from '@/domain/payroll/aguinaldo';
import type { PayrollRate } from '@/domain/payroll/contributions';
import { indexHolidays, type Holiday } from '@/domain/payroll/pay';
import { jobLaborCost } from '@/domain/payroll/job-labor';
import type { PayrollPolicy } from '@/domain/payroll/policy';
import {
  buildPayrollReport,
  priceEntry,
  type PricedEntry,
  type ReportEmployment,
  type ReportTimeEntry,
} from '@/domain/payroll/report';
import type { Database } from '../database.types';
import { founderClient } from '../session';

type SettingsRow = Database['public']['Tables']['payroll_settings']['Row'];
type EntryRow = Database['public']['Tables']['time_entries']['Row'];
type EmploymentRow = Database['public']['Tables']['employments']['Row'];

export function toPolicy(row: SettingsRow): PayrollPolicy {
  const h = (n: number) => Math.round(Number(n) * 60);
  return {
    nightStartMinute: parseTime(row.night_start),
    nightEndMinute: parseTime(row.night_end),
    mixedToNightThresholdMinutes: h(row.mixed_to_night_threshold_hours),
    dailyLimitMinutes: {
      diurna: h(row.daily_limit_diurna_hours),
      mixta: h(row.daily_limit_mixta_hours),
      nocturna: h(row.daily_limit_nocturna_hours),
    },
    weeklyLimitMinutes: {
      diurna: h(row.weekly_limit_diurna_hours),
      mixta: h(row.weekly_limit_mixta_hours),
      nocturna: h(row.weekly_limit_nocturna_hours),
    },
    overtimeMultiplier: Number(row.overtime_multiplier),
    holidayMultiplier: Number(row.holiday_multiplier),
    holidayOvertimeMultiplier: Number(row.holiday_overtime_multiplier),
    restDayMultiplier: Number(row.rest_day_multiplier),
    hourlyRateBasis: row.hourly_rate_basis === 'jornada' ? 'jornada' : 'contrato',
  };
}

export function toReportEntry(r: EntryRow): ReportTimeEntry {
  return {
    id: r.id,
    personId: r.person_id,
    jobId: r.job_id,
    workDate: r.work_date,
    startTime: r.start_time,
    endTime: r.end_time,
    breakMinutes: r.break_minutes,
    hours: r.hours === null ? null : Number(r.hours),
    isMakeUp: r.is_make_up,
    notes: r.notes,
  };
}

export function toReportEmployment(e: EmploymentRow): ReportEmployment {
  return {
    personId: e.person_id,
    startDate: e.start_date,
    endDate: e.end_date,
    dailyRate: Number(e.daily_rate),
    currency: e.currency as Currency,
    hoursPerDay: Number(e.hours_per_day),
    restWeekday: e.rest_weekday,
    ccssInsured: e.ccss_insured,
    insInsured: e.ins_insured,
  };
}

/** Settings in force on `date`: the latest row with effective_from <= date. */
export async function getPolicy(date: string): Promise<{ policy: PayrollPolicy; settings: SettingsRow }> {
  const supabase = await founderClient();
  const { data, error } = await supabase
    .from('payroll_settings')
    .select('*')
    .lte('effective_from', date)
    .order('effective_from', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('No hay parámetros de planilla vigentes para esa fecha.');
  return { policy: toPolicy(data), settings: data };
}

export async function listPayrollSettings() {
  const supabase = await founderClient();
  const { data, error } = await supabase
    .from('payroll_settings')
    .select('*')
    .order('effective_from', { ascending: false });
  if (error) throw error;
  return data;
}

export async function getHolidays(from: string, to: string): Promise<Holiday[]> {
  const supabase = await founderClient();
  const { data, error } = await supabase
    .from('holidays')
    .select('holiday_date, name, is_mandatory_paid')
    .gte('holiday_date', from)
    .lte('holiday_date', to);
  if (error) throw error;
  return data.map((h) => ({ date: h.holiday_date, name: h.name, isMandatoryPaid: h.is_mandatory_paid }));
}

export async function getRates(): Promise<PayrollRate[]> {
  const supabase = await founderClient();
  const { data, error } = await supabase.from('payroll_rates').select('*');
  if (error) throw error;
  return data.map((r) => ({
    name: r.name,
    payer: r.payer as PayrollRate['payer'],
    ratePct: Number(r.rate_pct),
    effectiveFrom: r.effective_from,
    effectiveTo: r.effective_to,
  }));
}

export async function getEmployments(): Promise<ReportEmployment[]> {
  const supabase = await founderClient();
  const { data, error } = await supabase.from('employments').select('*');
  if (error) throw error;
  return data.map(toReportEmployment);
}

/** Everything the payroll report needs, then the pure report (Q1.4, Q2.8–Q2.13). */
export async function getPayrollReport(params: { from: string; to: string; personId?: string }) {
  const supabase = await founderClient();
  const aguinaldoFrom = aguinaldoPeriodStart(params.to);
  const lower = params.from < aguinaldoFrom ? params.from : aguinaldoFrom;

  let entriesQuery = supabase
    .from('time_entries')
    .select('*')
    .gte('work_date', lower)
    .lte('work_date', params.to);
  if (params.personId) entriesQuery = entriesQuery.eq('person_id', params.personId);

  const [entries, people, employments, holidays, rates, { policy }] = await Promise.all([
    entriesQuery.then(({ data, error }) => {
      if (error) throw error;
      return data;
    }),
    supabase
      .from('people')
      .select('id, full_name')
      .then(({ data, error }) => {
        if (error) throw error;
        return data;
      }),
    getEmployments(),
    // +1 day: a shift that starts on the last day can end on the next one (Q2.3).
    getHolidays(lower, addDays(params.to, 1)),
    getRates(),
    getPolicy(params.to),
  ]);

  return buildPayrollReport({
    from: params.from,
    to: params.to,
    entries: entries.map(toReportEntry),
    people: people.map((p) => ({ id: p.id, name: p.full_name })),
    employments,
    holidays,
    rates,
    policy,
    personId: params.personId,
  });
}

/** Labor cost of one job, split by kind of time (Q2.12; labor input of DR-026). */
export async function getJobLabor(jobId: string) {
  const supabase = await founderClient();
  const { data: rows, error } = await supabase.from('time_entries').select('*').eq('job_id', jobId);
  if (error) throw error;
  if (rows.length === 0) return { priced: [], unpriced: [], cost: [] };
  const entries = rows.map(toReportEntry);
  const dates = entries.map((e) => e.workDate).sort();
  const [employments, holidays, rates, { policy }] = await Promise.all([
    getEmployments(),
    getHolidays(dates[0], addDays(dates[dates.length - 1], 1)),
    getRates(),
    getPolicy(dates[dates.length - 1]),
  ]);
  const holidayIndex = indexHolidays(holidays);
  const priced: PricedEntry[] = [];
  const unpriced: ReportTimeEntry[] = [];
  for (const e of entries) {
    const p = priceEntry(e, employments, holidayIndex, rates, policy);
    if (p) priced.push(p);
    else unpriced.push(e);
  }
  return { priced, unpriced, cost: jobLaborCost(priced) };
}
