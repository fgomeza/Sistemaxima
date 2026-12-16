import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { QuotesScreen } from '@/app/(app)/cotizaciones/quotes-screen';
import { queryWrapper } from './query-wrapper';

vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(), useRouter: () => ({ replace: vi.fn() }) }));

const quote = {
  id: 'q1',
  quote_number: 'CT-26-12',
  status: 'enviada',
  quote_date: '2026-12-10',
  currency: 'CRC',
  vat_rate: 13,
  client: { id: 'c1', name: 'Planta Norte', kind: 'Cliente' },
  end_client: null,
  items: [],
  totals: { subtotal: 280000, vat: 36400, total: 316400 },
};

describe('<QuotesScreen> (S-010)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('lists quotes with number, client, status and the DR-015 total', async () => {
    const fetch = vi.fn(async () => Response.json({ quotes: [quote] }));
    vi.stubGlobal('fetch', fetch);
    render(<QuotesScreen />, { wrapper: queryWrapper().wrapper });

    const link = await screen.findByRole('link', { name: /CT-26-12/ });
    expect(link).toHaveAttribute('href', '/cotizaciones/q1');
    expect(link).toHaveTextContent('Planta Norte');
    expect(link).toHaveTextContent('enviada');
    expect(link).toHaveTextContent('316');
    expect(fetch).toHaveBeenCalledWith('/api/cotizaciones', expect.anything());
    expect(screen.getByRole('link', { name: 'Nueva cotización' })).toHaveAttribute('href', '/cotizaciones/nueva');
  });
});
