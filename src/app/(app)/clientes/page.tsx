import Link from 'next/link';
import { LinkButton } from '@/components/ui/button';
import { Badge, EmptyState, PageHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/form';
import { listClients } from '@/server/queries/core';

export const metadata = { title: 'Clientes' };

// S-011
export default async function ClientsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const clients = await listClients({ search: q?.slice(0, 100) });
  return (
    <>
      <PageHeader title="Clientes" description="Por ahora, cada sede o planta es un cliente aparte." actions={<LinkButton href="/clientes/nuevo">Nuevo cliente</LinkButton>} />
      <form className="mb-4" role="search">
        <label htmlFor="q" className="sr-only">Buscar cliente</label>
        <Input id="q" name="q" type="search" placeholder="Buscar por nombre…" defaultValue={q ?? ''} />
      </form>
      {clients.length === 0 ? (
        <EmptyState>{q ? 'Ningún cliente coincide.' : 'No hay clientes registrados.'}</EmptyState>
      ) : (
        <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {clients.map((c) => (
            <li key={c.id}>
              <Link href={`/clientes/${c.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50">
                <span>
                  <span className="font-medium">{c.name}</span>
                  {c.contact_name && <span className="block text-sm text-slate-600">{c.contact_name}</span>}
                </span>
                <span className="flex gap-1">
                  {c.kind === 'Intermediario' && <Badge tone="violet">Intermediario</Badge>}
                  {!c.is_active && <Badge>Inactivo</Badge>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
