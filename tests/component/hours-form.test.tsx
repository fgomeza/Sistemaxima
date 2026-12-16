import { QueryClient } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { HoursForm } from '@/app/(app)/horas/hours-form';
import { saveTimeEntries } from '@/server/actions/time-entries';
import { policy } from '../unit/payroll/fixtures';
import { queryWrapper } from './query-wrapper';

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: () => {}, push: () => {} }) }));
vi.mock('@/server/actions/time-entries', () => ({ saveTimeEntries: vi.fn() }));

const people = [{ id: 'p1', name: 'Trabajador Uno Ejemplo' }];
const job = { id: 'j1', title: 'Limpieza de bodega', clientName: 'Cliente Ejemplo', startTime: '07:00:00', scheduledDate: '2026-11-24' };

function renderForm(props: Partial<React.ComponentProps<typeof HoursForm>> = {}, timeFormat: '24h' | '12h' = '24h') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  client.setQueryData(['session'], { personName: 'Fran', email: null, timeFormat });
  return render(
    <HoursForm date="2026-11-24" jobs={[job]} initialJobId={null} crews={{ j1: ['p1'] }} people={people} policy={policy} holidays={[]} {...props} />,
    { wrapper: queryWrapper(client).wrapper },
  );
}

describe('<HoursForm> Registrar horas with the two-box time picker (Q9.1–Q9.3)', () => {
  it('types a night shift and shows its preview', async () => {
    const user = userEvent.setup();
    renderForm();
    await user.selectOptions(screen.getByLabelText('Agregar persona'), 'p1');

    // Q9.2: a new row starts empty when there is no job.
    expect(screen.getByLabelText('Entrada')).toHaveValue('');
    await user.click(screen.getByLabelText('Entrada'));
    await user.keyboard('2000');
    await user.click(screen.getByLabelText('Salida'));
    await user.keyboard('0400');

    expect(screen.getByText('nocturna')).toBeInTheDocument();
    expect(screen.getByText('2 h extra')).toBeInTheDocument();
  });

  it('Q9.3 Descanso is on its own row, below Entrada and Salida', async () => {
    const user = userEvent.setup();
    renderForm();
    await user.selectOptions(screen.getByLabelText('Agregar persona'), 'p1');
    const timesRow = screen.getByLabelText('Entrada').closest('[data-times-row]');
    expect(timesRow).toContainElement(screen.getByLabelText('Salida'));
    expect(timesRow).not.toContainElement(screen.getByLabelText('Descanso (min)'));
  });

  it("Q9.2 still proposes the job's start time as the crew's entry", () => {
    renderForm({ initialJobId: 'j1' });
    expect(screen.getByLabelText('Entrada')).toHaveValue('07');
    expect(screen.getByLabelText('Entrada, minutos')).toHaveValue('00');
    expect(screen.getByLabelText('Salida')).toHaveValue('');
  });

  it('Q9.4 in 12 h, Guardar turnos with AM/PM missing does not save and asks for it', async () => {
    const user = userEvent.setup();
    renderForm({}, '12h');
    await user.selectOptions(screen.getByLabelText('Agregar persona'), 'p1');
    await user.click(screen.getByLabelText('Entrada'));
    await user.keyboard('730');
    await user.click(screen.getByRole('button', { name: 'Guardar turnos' }));
    expect(saveTimeEntries).not.toHaveBeenCalled();
    expect(screen.getAllByText('Elija AM o PM.').length).toBeGreaterThan(0);
  });
});
