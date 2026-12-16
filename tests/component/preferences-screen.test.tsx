import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PreferencesScreen } from '@/app/(app)/configuracion/preferencias/preferences-screen';
import { saveUserSettings } from '@/server/actions/preferences';
import { queryWrapper } from './query-wrapper';

// Q9.4: each user picks 12 or 24 h for themselves in Configuración → Mis preferencias.

vi.mock('@/server/actions/preferences', () => ({
  saveUserSettings: vi.fn(async () => ({ status: 'ok', message: 'Preferencias guardadas.' })),
}));

describe('<PreferencesScreen> Q9.4', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('shows the saved format and saves the new one', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ timeFormat: '24h' })));
    render(<PreferencesScreen />, { wrapper: queryWrapper().wrapper });

    const select = await screen.findByLabelText('Formato de hora');
    expect(select).toHaveValue('24h');
    fireEvent.change(select, { target: { value: '12h' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(saveUserSettings).toHaveBeenCalled());
    const form = vi.mocked(saveUserSettings).mock.calls[0][1];
    expect(form.get('time_format')).toBe('12h');
    expect(await screen.findByText('Preferencias guardadas.')).toBeInTheDocument();
  });
});
