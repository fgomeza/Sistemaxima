'use server';
import 'server-only';
import { revalidatePath } from 'next/cache';
import { dbError, parseForm, type ActionState } from '../forms';
import { companySchema } from '../schemas';
import { founderClient } from '../session';

// S-003: the company has a single row.
export async function saveCompany(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = parseForm(companySchema, form);
  if (!parsed.ok) return parsed.state;
  const supabase = await founderClient();
  const { data: existing } = await supabase.from('company').select('id').maybeSingle();
  const { error } = existing
    ? await supabase.from('company').update(parsed.data).eq('id', existing.id)
    : await supabase.from('company').insert(parsed.data);
  if (error) return dbError(error);
  revalidatePath('/empresa');
  return { status: 'ok', message: 'Guardado.' };
}
