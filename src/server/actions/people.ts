'use server';
import 'server-only';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { publicEnv } from '@/lib/env';
import { dbError, parseForm, type ActionState } from '../forms';
import { closeEmploymentSchema, employmentSchema, personSchema, uuid } from '../schemas';
import { founderClient, requireFounder } from '../session';
import { createAdminClient } from '../supabase';

// S-013 people and employments.
export async function createPerson(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = parseForm(personSchema, form);
  if (!parsed.ok) return parsed.state;
  const supabase = await founderClient();
  const { data, error } = await supabase.from('people').insert(parsed.data).select('id').single();
  if (error) return dbError(error);
  revalidatePath('/personas');
  redirect(`/personas/${data.id}`);
}

export async function updatePerson(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  const parsed = parseForm(personSchema, form);
  if (!parsed.ok) return parsed.state;
  const supabase = await founderClient();
  const { error } = await supabase.from('people').update(parsed.data).eq('id', uuid.parse(id));
  if (error) return dbError(error);
  revalidatePath('/personas');
  revalidatePath(`/personas/${id}`);
  return { status: 'ok', message: 'Guardado.' };
}

/** A change of terms closes the current employment and opens a new one (glosario). */
export async function createEmployment(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = parseForm(employmentSchema, form);
  if (!parsed.ok) return parsed.state;
  const supabase = await founderClient();
  const { error } = await supabase.from('employments').insert(parsed.data);
  if (error) {
    if (error.code === '23P01') {
      return { status: 'error', message: 'Se traslapa con otra contratación. Cierra la vigente primero (con fecha final).' };
    }
    return dbError(error);
  }
  revalidatePath(`/personas/${parsed.data.person_id}`);
  return { status: 'ok', message: 'Contratación agregada.' };
}

export async function closeEmployment(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = parseForm(closeEmploymentSchema, form);
  if (!parsed.ok) return parsed.state;
  const supabase = await founderClient();
  const { data, error } = await supabase
    .from('employments')
    .update({ end_date: parsed.data.end_date })
    .eq('id', parsed.data.id)
    .select('person_id')
    .single();
  if (error) return dbError(error);
  revalidatePath(`/personas/${data.person_id}`);
  return { status: 'ok', message: 'Contratación cerrada.' };
}

/**
 * Gives a person founder access: invites the email (Auth admin API, the only use of the secret
 * key) and links the login to the person (AR-004). Workers get no access in the MVP (Q1.5).
 */
export async function grantFounderAccess(personId: string): Promise<ActionState> {
  await requireFounder();
  const supabase = await founderClient();
  const { data: person, error } = await supabase
    .from('people')
    .select('id, email, auth_user_id')
    .eq('id', uuid.parse(personId))
    .single();
  if (error) return dbError(error);
  if (!person.email) return { status: 'error', message: 'La persona necesita un correo para entrar.' };

  let authUserId = person.auth_user_id;
  if (!authUserId) {
    const admin = createAdminClient();
    const invited = await admin.auth.admin.inviteUserByEmail(person.email, {
      redirectTo: `${publicEnv().siteUrl}/auth/confirm`,
    });
    if (invited.data.user) {
      authUserId = invited.data.user.id;
    } else {
      // Already registered: find the existing login by email.
      const { data: list } = await admin.auth.admin.listUsers({ perPage: 1000 });
      authUserId = list?.users.find((u) => u.email?.toLowerCase() === person.email!.toLowerCase())?.id ?? null;
      if (!authUserId) return { status: 'error', message: `No se pudo invitar: ${invited.error?.message ?? 'error desconocido'}` };
    }
    const link = await supabase.from('people').update({ auth_user_id: authUserId }).eq('id', person.id);
    if (link.error) return dbError(link.error);
  }

  const role = await supabase
    .from('user_roles')
    .upsert({ auth_user_id: authUserId, role: 'founder' }, { onConflict: 'auth_user_id' });
  if (role.error) return dbError(role.error);
  revalidatePath(`/personas/${person.id}`);
  return { status: 'ok', message: 'Acceso de socio activado. Le llegó un correo de invitación.' };
}

export async function revokeAccess(personId: string): Promise<ActionState> {
  const session = await requireFounder();
  const supabase = await founderClient();
  const { data: person, error } = await supabase
    .from('people')
    .select('id, auth_user_id')
    .eq('id', uuid.parse(personId))
    .single();
  if (error) return dbError(error);
  if (!person.auth_user_id) return { status: 'ok' };
  if (person.auth_user_id === session.userId) {
    return { status: 'error', message: 'No puedes quitarte el acceso a ti mismo.' };
  }
  const del = await supabase.from('user_roles').delete().eq('auth_user_id', person.auth_user_id);
  if (del.error) return dbError(del.error);
  revalidatePath(`/personas/${person.id}`);
  return { status: 'ok', message: 'Acceso quitado.' };
}
