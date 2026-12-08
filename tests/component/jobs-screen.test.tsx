import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { JobsScreen } from '@/app/(app)/trabajos/jobs-screen';
import { queryWrapper } from './query-wrapper';

vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams('vista=todos') }));

const job = {
  id: 'j1',
  title: 'Limpieza de campanas',
  status: 'programado',
  scheduled_date: '2026-12-10',
  start_time: '07:00:00',
  amount: null,
  currency: 'CRC',
  client: { id: 'c1', name: 'Planta Norte' },
  end_client: null,
};

describe('<JobsScreen> (S-014, ADR 0002)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('shows a skeleton, then the jobs of the view in the URL', async () => {
    const fetch = vi.fn(async () => Response.json({ jobs: [job] }));
    vi.stubGlobal('fetch', fetch);
    render(<JobsScreen />, { wrapper: queryWrapper().wrapper });

    expect(screen.getByRole('status')).toHaveTextContent('Cargando');
    expect(await screen.findByText('Limpieza de campanas')).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith('/api/trabajos?vista=todos', expect.anything());
    expect(screen.getByRole('link', { name: 'Todos' })).toHaveAttribute('aria-current', 'page');
  });

  it('shows an error with a retry button when the API fails', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: 'boom' }, { status: 500 })));
    render(<JobsScreen />, { wrapper: queryWrapper().wrapper });
    expect(await screen.findByRole('alert')).toHaveTextContent('boom');
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });
});
