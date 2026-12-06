'use server';
import 'server-only';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { dbError, parseForm, type ActionState } from '../forms';
import { crewMemberSchema, jobSchema, uuid } from '../schemas';
import { founderClient } from '../session';

// S-014 jobs and crews.
export async function createJob(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = parseForm(jobSchema, form);
  if (!parsed.ok) return parsed.state;
  const supabase = await founderClient();
  const { data, error } = await supabase.from('jobs').insert(parsed.data).select('id').single();
  if (error) return dbError(error);
  revalidatePath('/trabajos');
  redirect(`/trabajos/${data.id}`);
}

export async function updateJob(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  const parsed = parseForm(jobSchema, form);
  if (!parsed.ok) return parsed.state;
  const supabase = await founderClient();
  const { error } = await supabase.from('jobs').update(parsed.data).eq('id', uuid.parse(id));
  if (error) return dbError(error);
  revalidatePath('/trabajos');
  revalidatePath(`/trabajos/${id}`);
  return { status: 'ok', message: 'Guardado.' };
}

export async function addCrewMember(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = parseForm(crewMemberSchema, form);
  if (!parsed.ok) return parsed.state;
  const supabase = await founderClient();
  const { error } = await supabase.from('job_workers').insert(parsed.data);
  if (error) return dbError(error);
  revalidatePath(`/trabajos/${parsed.data.job_id}`);
  return { status: 'ok' };
}

export async function removeCrewMember(jobId: string, crewId: string): Promise<void> {
  const supabase = await founderClient();
  await supabase.from('job_workers').delete().eq('id', uuid.parse(crewId));
  revalidatePath(`/trabajos/${jobId}`);
}

export async function toggleOnClientList(jobId: string, crewId: string, value: boolean): Promise<void> {
  const supabase = await founderClient();
  await supabase.from('job_workers').update({ on_client_list: value }).eq('id', uuid.parse(crewId));
  revalidatePath(`/trabajos/${jobId}`);
}
