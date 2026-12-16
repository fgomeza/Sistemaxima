import { fireEvent, render as baseRender, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BottomNav } from '@/components/layout/nav';
import { queryWrapper } from './query-wrapper';

const nav = vi.hoisted(() => ({ path: '/' }));
vi.mock('next/navigation', () => ({ usePathname: () => nav.path }));

const render = (ui: React.ReactElement) => baseRender(ui, { wrapper: queryWrapper().wrapper });
const moreButton = () => screen.getByRole('button', { name: 'Más' });

describe('<BottomNav> "Más" panel', () => {
  beforeEach(() => {
    nav.path = '/';
  });

  it('opens in place, without a route, and lists the other sections', () => {
    render(<BottomNav />);
    expect(screen.queryByRole('navigation', { name: 'Más opciones' })).not.toBeInTheDocument();
    fireEvent.click(moreButton());
    expect(moreButton()).toHaveAttribute('aria-expanded', 'true');
    const panel = screen.getByRole('navigation', { name: 'Más opciones' });
    for (const label of ['Cotizaciones', 'Clientes', 'Personas', 'Empresa', 'Configuración']) {
      expect(panel).toHaveTextContent(label);
    }
  });

  it('closes with Escape, the backdrop, or the button again', () => {
    render(<BottomNav />);
    fireEvent.click(moreButton());
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(moreButton()).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(moreButton());
    fireEvent.click(screen.getByTestId('more-backdrop'));
    expect(moreButton()).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(moreButton());
    fireEvent.click(moreButton());
    expect(moreButton()).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes when the route changes', () => {
    const { rerender } = render(<BottomNav />);
    fireEvent.click(moreButton());
    nav.path = '/clientes';
    rerender(<BottomNav />);
    expect(moreButton()).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('<BottomNav> prefetch (ADR 0002)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('starts loading a section when its link is touched, once', async () => {
    const fetch = vi.fn(async () => Response.json({ jobs: [] }));
    vi.stubGlobal('fetch', fetch);
    render(<BottomNav />);
    const link = screen.getByRole('link', { name: 'Trabajos' });
    fireEvent.touchStart(link);
    fireEvent.pointerEnter(link);
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
    expect(fetch).toHaveBeenCalledWith('/api/trabajos?vista=proximos', expect.anything());
  });
});
