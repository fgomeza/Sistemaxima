'use server';
import 'server-only';
import { dbError, parseForm, type ActionState } from '../forms';
import { crewMemberSchema, jobSchema, uuid } from '../schemas';
import { founderClient } from '../session';

// S-014 jobs and crews. The client refetches its queries after each success (ADR 0002).
export async function createJob(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = parseForm(jobSchema, form);
  if (!parsed.ok) return parsed.state;
  const supabase = await founderClient();
  const { data, error } = await supabase.from('jobs').insert(parsed.data).select('id').single();
  if (error) return dbError(error);
  return { status: 'ok', id: data.id };
}

export async function updateJob(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  const parsed = parseForm(jobSchema, form);
  if (!parsed.ok) return parsed.state;
  const supabase = await founderClient();
  const { error } = await supabase.from('jobs').update(parsed.data).eq('id', uuid.parse(id));
  if (error) return dbError(error);
  return { status: 'ok', message: 'Guardado.' };
}

export async function addCrewMember(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = parseForm(crewMemberSchema, form);
  if (!parsed.ok) return parsed.state;
  const supabase = await founderClient();
  const { error } = await supabase.from('job_workers').insert(parsed.data);
  if (error) return dbError(error);
  return { status: 'ok' };
}

export async function removeCrewMember(crewId: string): Promise<ActionState> {
  const supabase = await founderClient();
  const { error } = await supabase.from('job_workers').delete().eq('id', uuid.parse(crewId));
  return error ? dbError(error) : { status: 'ok' };
}

export async function toggleOnClientList(crewId: string, value: boolean): Promise<ActionState> {
  const supabase = await founderClient();
  const { error } = await supabase.from('job_workers').update({ on_client_list: value }).eq('id', uuid.parse(crewId));
  return error ? dbError(error) : { status: 'ok' };
}
