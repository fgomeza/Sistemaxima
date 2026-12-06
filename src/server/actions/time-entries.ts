'use server';
import 'server-only';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { dbError, parseForm, type ActionState } from '../forms';
import { timeEntriesSchema, timeEntryUpdateSchema, uuid } from '../schemas';
import { founderClient } from '../session';

/** Q2.1/Q2.2: a founder records each person's start and end from the signed sheet. */
export async function saveTimeEntries(input: unknown): Promise<ActionState> {
  const parsed = timeEntriesSchema.safeParse(input);
  if (!parsed.success) {
    return { status: 'error', message: z.prettifyError(parsed.error) };
  }
  const { work_date, job_id, rows } = parsed.data;
  const supabase = await founderClient();
  const { error } = await supabase.from('time_entries').insert(
    rows.map((r) => ({
      ...r,
      break_minutes: r.start_time ? r.break_minutes : 0,
      work_date,
      job_id,
    })),
  );
  if (error) {
    if (error.code === '23P01') {
      return { status: 'error', message: 'Alguna persona ya tiene un turno que choca con esas horas ese día.' };
    }
    return dbError(error);
  }
  revalidatePath('/horas');
  if (job_id) revalidatePath(`/trabajos/${job_id}`);
  return { status: 'ok', message: rows.length === 1 ? 'Turno guardado.' : `${rows.length} turnos guardados.` };
}

export async function updateTimeEntry(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = parseForm(timeEntryUpdateSchema, form);
  if (!parsed.ok) return parsed.state;
  const { id, ...values } = parsed.data;
  const hasTimes = values.start_time !== null && values.end_time !== null;
  if (!(hasTimes && values.start_time !== values.end_time && values.hours === null) && !(values.start_time === null && values.end_time === null && values.hours !== null)) {
    return { status: 'error', message: 'Pon entrada y salida (distintas), o solo el total de horas.' };
  }
  const supabase = await founderClient();
  const { error } = await supabase
    .from('time_entries')
    .update({ ...values, break_minutes: hasTimes ? values.break_minutes : 0 })
    .eq('id', id);
  if (error) return dbError(error);
  revalidatePath('/horas');
  redirect(`/horas?fecha=${values.work_date}`);
}

export async function deleteTimeEntry(id: string): Promise<void> {
  const supabase = await founderClient();
  const { data } = await supabase.from('time_entries').delete().eq('id', uuid.parse(id)).select('job_id').maybeSingle();
  revalidatePath('/horas');
  if (data?.job_id) revalidatePath(`/trabajos/${data.job_id}`);
}
