import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EnvBadge } from '@/components/layout/env-badge';

// ADR 0003: the dev branch (fictitious data) must never be mistaken for the real one.
// NEXT_PUBLIC_DB_ENV is fixed per Netlify context at build time (netlify.toml).
describe('<EnvBadge>', () => {
  it('shows DEV on the dev branch', () => {
    render(<EnvBadge env="dev" />);
    expect(screen.getByText('DEV')).toHaveAccessibleName('Datos de prueba (rama dev)');
  });

  it('shows nothing in production', () => {
    const { container } = render(<EnvBadge env="prod" />);
    expect(container).toBeEmptyDOMElement();
  });

  it('shows nothing when the variable is not set (Supabase, local without Neon)', () => {
    const { container } = render(<EnvBadge env={undefined} />);
    expect(container).toBeEmptyDOMElement();
  });
});
