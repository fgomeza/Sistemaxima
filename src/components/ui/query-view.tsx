'use client';
import type { UseQueryResult } from '@tanstack/react-query';
import { NotFoundError } from '@/lib/api-client';
import { Button } from './button';
import { EmptyState } from './card';
import { ScreenSkeleton } from './screen-skeleton';

/** Renders a screen query: skeleton while loading, "no encontrado", an error with retry, or the data. */
export function QueryView<T>({
  query,
  header = true,
  children,
}: {
  query: UseQueryResult<T>;
  /** Whether the skeleton includes a title (false when the screen already shows its header). */
  header?: boolean;
  children: (data: T) => React.ReactNode;
}) {
  if (query.data !== undefined) return <>{children(query.data)}</>;
  if (query.error instanceof NotFoundError) return <EmptyState>No se encontró lo que buscabas.</EmptyState>;
  if (query.error) {
    return (
      <div role="alert" className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">
        <p>No se pudieron cargar los datos: {query.error.message}</p>
        <Button variant="secondary" onClick={() => void query.refetch()}>
          Reintentar
        </Button>
      </div>
    );
  }
  return <ScreenSkeleton header={header} />;
}
