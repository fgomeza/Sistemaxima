'use server';
import 'server-only';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { publicEnv } from '@/lib/env';
import type { ActionState } from '../forms';
import { createClient } from '../supabase';

const emailSchema = z.email('Correo no válido.').transform((v) => v.trim().toLowerCase());

export type LoginState = ActionState & { email?: string; step?: 'email' | 'code' };

/** Q6.2: sends a 6-digit code and a link. Only existing users (no public sign-up). */
export async function sendLoginCode(_: LoginState, form: FormData): Promise<LoginState> {
  const parsed = emailSchema.safeParse(String(form.get('email') ?? '').trim());
  if (!parsed.success) return { status: 'error', message: 'Correo no válido.', step: 'email' };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data,
    options: { shouldCreateUser: false, emailRedirectTo: `${publicEnv().siteUrl}/auth/confirm` },
  });
  if (error) {
    // Same answer whether or not the address exists, so the form does not reveal who has access.
    console.error('signInWithOtp', error.message);
  }
  return {
    status: 'ok',
    message: 'Si el correo tiene acceso, te llegó un correo para entrar. Revisa también la carpeta de spam.',
    email: parsed.data,
    step: 'code',
  };
}

export async function verifyLoginCode(_: LoginState, form: FormData): Promise<LoginState> {
  const email = emailSchema.safeParse(String(form.get('email') ?? ''));
  const token = String(form.get('token') ?? '').replace(/\s/g, '');
  if (!email.success || !/^\d{6,10}$/.test(token)) {
    return { status: 'error', message: 'Escribe el código que te llegó.', email: email.data, step: 'code' };
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ email: email.data, token, type: 'email' });
  if (error) {
    return { status: 'error', message: 'El código no es válido o ya venció.', email: email.data, step: 'code' };
  }
  redirect('/');
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/login');
}
