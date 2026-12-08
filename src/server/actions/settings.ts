'use server';
import 'server-only';
import { dbError, parseForm, type ActionState } from '../forms';
import { holidaySchema, payrollRateSchema, payrollSettingsSchema, uuid } from '../schemas';
import { founderClient } from '../session';

// Dated payroll parameters (Q2.6, Q2.9). Changes add rows with dates instead of rewriting history.
export async function createHoliday(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = parseForm(holidaySchema, form);
  if (!parsed.ok) return parsed.state;
  const supabase = await founderClient();
  const { error } = await supabase.from('holidays').insert(parsed.data);
  if (error) return dbError(error);
  return { status: 'ok', message: 'Feriado agregado.' };
}

export async function deleteHoliday(id: string): Promise<ActionState> {
  const supabase = await founderClient();
  const { error } = await supabase.from('holidays').delete().eq('id', uuid.parse(id));
  return error ? dbError(error) : { status: 'ok' };
}

export async function createPayrollRate(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = parseForm(payrollRateSchema, form);
  if (!parsed.ok) return parsed.state;
  const supabase = await founderClient();
  const { error } = await supabase.from('payroll_rates').insert(parsed.data);
  if (error) return dbError(error);
  return { status: 'ok', message: 'Tasa agregada.' };
}

export async function deletePayrollRate(id: string): Promise<ActionState> {
  const supabase = await founderClient();
  const { error } = await supabase.from('payroll_rates').delete().eq('id', uuid.parse(id));
  return error ? dbError(error) : { status: 'ok' };
}

export async function createPayrollSettings(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = parseForm(payrollSettingsSchema, form);
  if (!parsed.ok) return parsed.state;
  const supabase = await founderClient();
  const { error } = await supabase
    .from('payroll_settings')
    .upsert(parsed.data, { onConflict: 'effective_from' });
  if (error) return dbError(error);
  return { status: 'ok', message: 'Parámetros guardados.' };
}
