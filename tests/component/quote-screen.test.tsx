import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { QuoteScreen } from '@/app/(app)/cotizaciones/[id]/quote-screen';
import { acceptQuote, saveQuoteItems } from '@/server/actions/quotes';
import { queryWrapper } from './query-wrapper';

const router = { push: vi.fn() };
vi.mock('next/navigation', () => ({ useParams: () => ({ id: 'q1' }), useRouter: () => router }));
vi.mock('@/server/actions/quotes', () => ({
  acceptQuote: vi.fn(async () => ({ status: 'ok', id: 'j9' })),
  saveQuoteItems: vi.fn(async () => ({ status: 'ok', message: 'Líneas guardadas.' })),
  setQuoteStatus: vi.fn(async () => ({ status: 'ok' })),
  updateQuote: vi.fn(async () => ({ status: 'ok' })),
}));

function view(status = 'enviada') {
  return {
    quote: {
      id: 'q1',
      quote_number: 'CT-26-12',
      status,
      client_id: 'c1',
      end_client_id: null,
      contact_name: null,
      quote_date: '2026-12-10',
      valid_until: null,
      currency: 'CRC',
      vat_rate: 13,
      description: 'Limpieza de campanas',
      terms: null,
      follow_up_date: null,
      client: { id: 'c1', name: 'Planta Norte', kind: 'Cliente' },
      end_client: null,
      items: [
        { id: 'i1', line_number: 1, description: 'Campana grande', quantity: 3, unit: 'campana', unit_price: 85000 },
        { id: 'i2', line_number: 2, description: 'Descuento por contrato', quantity: 1, unit: null, unit_price: -15000 },
      ],
      totals: { subtotal: 240000, vat: 31200, total: 271200 },
    },
    clients: [{ id: 'c1', name: 'Planta Norte', kind: 'Cliente' }],
    jobs: [],
  };
}

describe('<QuoteScreen> (S-010)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('DR-015 shows subtotal, IVA and total, recomputed as lines change', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json(view())));
    render(<QuoteScreen />, { wrapper: queryWrapper().wrapper });

    const totals = await screen.findByRole('region', { name: 'Totales' });
    expect(totals).toHaveTextContent(/Subtotal.*240\s?000/);
    expect(totals).toHaveTextContent(/IVA \(13 %\).*31\s?200/);
    expect(totals).toHaveTextContent(/Total.*271\s?200/);

    fireEvent.change(screen.getAllByLabelText('Cantidad')[0], { target: { value: '4' } });
    expect(totals).toHaveTextContent(/Subtotal.*325\s?000/);

    fireEvent.click(screen.getByRole('button', { name: 'Guardar líneas' }));
    await waitFor(() =>
      expect(saveQuoteItems).toHaveBeenCalledWith('q1', [
        { description: 'Campana grande', quantity: '4', unit: 'campana', unit_price: '85000' },
        { description: 'Descuento por contrato', quantity: '1', unit: null, unit_price: '-15000' },
      ]),
    );
  });

  it('R28 "Aceptar y crear trabajo" creates the job and opens it to assign the crew', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json(view())));
    render(<QuoteScreen />, { wrapper: queryWrapper().wrapper });

    const accept = await screen.findByRole('region', { name: 'Aceptar y crear trabajo' });
    expect(within(accept).getByLabelText('Monto del trabajo (con IVA)')).toHaveValue(271200);
    fireEvent.change(within(accept).getByLabelText('Fecha del trabajo'), { target: { value: '2026-12-20' } });
    fireEvent.click(within(accept).getByRole('button', { name: 'Aceptar y crear trabajo' }));

    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/trabajos/j9'));
    const form = vi.mocked(acceptQuote).mock.calls[0][2] as FormData;
    expect(form.get('scheduled_date')).toBe('2026-12-20');
  });

  it('Q8.9 an accepted quote is read-only but can create another visit (Q8.2)', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json(view('aceptada'))));
    render(<QuoteScreen />, { wrapper: queryWrapper().wrapper });

    await screen.findByRole('region', { name: 'Totales' });
    expect(screen.queryByRole('button', { name: 'Guardar líneas' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Crear otra visita' })).toBeInTheDocument();
  });

  it('a rejected quote cannot be accepted', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json(view('rechazada'))));
    render(<QuoteScreen />, { wrapper: queryWrapper().wrapper });

    await screen.findByRole('region', { name: 'Totales' });
    expect(screen.queryByRole('region', { name: 'Aceptar y crear trabajo' })).not.toBeInTheDocument();
  });
});
