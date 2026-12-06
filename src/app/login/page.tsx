import { redirect } from 'next/navigation';
import { getSession } from '@/server/session';
import { LoginForm } from './login-form';

export const metadata = { title: 'Entrar' };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const session = await getSession();
  if (session?.isFounder) redirect('/');
  const { error } = await searchParams;
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-brand-700">Sistemaxima</h1>
        <p className="mb-6 mt-1 text-slate-600">Entra con tu correo. Te enviamos un código.</p>
        {error && <p role="alert" className="mb-4 text-sm text-red-700">El enlace no es válido o ya venció. Pide un código nuevo.</p>}
        <LoginForm />
      </div>
    </main>
  );
}
