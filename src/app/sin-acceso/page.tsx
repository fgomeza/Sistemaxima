import { signOut } from '@/server/actions/auth';

export const metadata = { title: 'Sin acceso' };

// Q1.5: in the MVP only founders use the app.
export default function NoAccessPage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
        <h1 className="text-xl font-bold">Todavía no tienes acceso</h1>
        <p className="mt-2 text-slate-600">Por ahora solo los socios usan Sistemaxima.</p>
        <form action={signOut} className="mt-4">
          <button type="submit" className="text-brand-700 underline">
            Salir
          </button>
        </form>
      </div>
    </main>
  );
}
