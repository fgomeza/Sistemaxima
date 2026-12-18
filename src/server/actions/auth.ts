'use server';
import 'server-only';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { authProvider } from '../auth';
import type { ActionState } from '../forms';

const emailSchema = z.email('Correo no válido.').transform((v) => v.trim().toLowerCase());

export type LoginState = ActionState & { email?: string; step?: 'email' | 'code' };

/** Q6.2: sends a 6-digit code and a link. Only existing users (no public sign-up). */
export async function sendLoginCode(_: LoginState, form: FormData): Promise<LoginState> {
  const parsed = emailSchema.safeParse(String(form.get('email') ?? '').trim());
  if (!parsed.success) return { status: 'error', message: 'Correo no válido.', step: 'email' };
  // Same answer whether or not the address exists, so the form does not reveal who has access.
  await authProvider().sendCode(parsed.data);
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
  if (!(await authProvider().verifyCode(email.data, token))) {
    return { status: 'error', message: 'El código no es válido o ya venció.', email: email.data, step: 'code' };
  }
  redirect('/');
}

export async function signOut() {
  await authProvider().signOut();
  redirect('/login');
}
