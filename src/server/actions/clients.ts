'use server';
import 'server-only';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { dbError, parseForm, type ActionState } from '../forms';
import { clientSchema, uuid } from '../schemas';
import { founderClient } from '../session';

// S-011 clients. Q3.4: one client per site for now.
export async function createClientRecord(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = parseForm(clientSchema, form);
  if (!parsed.ok) return parsed.state;
  const supabase = await founderClient();
  const { data, error } = await supabase.from('clients').insert(parsed.data).select('id').single();
  if (error) return dbError(error);
  revalidatePath('/clientes');
  redirect(`/clientes/${data.id}`);
}

export async function updateClientRecord(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  const parsed = parseForm(clientSchema, form);
  if (!parsed.ok) return parsed.state;
  const supabase = await founderClient();
  const { error } = await supabase.from('clients').update(parsed.data).eq('id', uuid.parse(id));
  if (error) return dbError(error);
  revalidatePath('/clientes');
  revalidatePath(`/clientes/${id}`);
  return { status: 'ok', message: 'Guardado.' };
}
