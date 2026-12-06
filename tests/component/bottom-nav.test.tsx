import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BottomNav } from '@/components/layout/nav';

const nav = vi.hoisted(() => ({ path: '/' }));
vi.mock('next/navigation', () => ({ usePathname: () => nav.path }));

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
    for (const label of ['Clientes', 'Personas', 'Empresa', 'Configuración']) {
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
