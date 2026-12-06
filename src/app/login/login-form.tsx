'use client';
import { useActionState } from 'react';
import { Field, Input } from '@/components/ui/form';
import { FormMessage, SubmitButton } from '@/components/ui/form-status';
import { sendLoginCode, verifyLoginCode, type LoginState } from '@/server/actions/auth';

const initial: LoginState = { status: 'idle', step: 'email' };

export function LoginForm() {
  const [sent, send] = useActionState(sendLoginCode, initial);
  const [verified, verify] = useActionState(verifyLoginCode, initial);
  const onCodeStep = sent.step === 'code' || verified.step === 'code';
  const email = verified.email ?? sent.email ?? '';

  if (!onCodeStep) {
    return (
      <form action={send} className="space-y-4">
        <Field label="Correo" name="email">
          {(p) => <Input {...p} type="email" autoComplete="email" inputMode="email" required autoFocus />}
        </Field>
        <FormMessage state={sent} />
        <SubmitButton className="w-full" pendingText="Enviando…">
          Enviarme un código
        </SubmitButton>
      </form>
    );
  }

  return (
    <form action={verify} className="space-y-4">
      <FormMessage state={verified.status === 'idle' ? sent : verified} />
      <p className="text-sm text-slate-600">
        Toca el enlace del correo desde este mismo navegador, o escribe aquí el código si el correo lo trae.
      </p>
      <input type="hidden" name="email" value={email} />
      <Field label={`Código enviado a ${email}`} name="token">
        {(p) => (
          <Input {...p} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]*" maxLength={12} required autoFocus className="text-center text-2xl tracking-widest" />
        )}
      </Field>
      <SubmitButton className="w-full" pendingText="Verificando…">
        Entrar
      </SubmitButton>
      <a href="/login" className="block text-center text-sm text-brand-700 underline">
        Usar otro correo
      </a>
    </form>
  );
}
