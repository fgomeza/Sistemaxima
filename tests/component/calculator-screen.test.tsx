import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CalculatorScreen } from '@/app/(app)/planilla/calculadora/calculator-screen';
import { formatMoney } from '@/lib/format';
import { policy } from '../unit/payroll/fixtures';
import { queryWrapper } from './query-wrapper';

// toHaveTextContent collapses the received non-breaking spaces of es-CR numbers, not the expected ones.
const crc = (n: number) => formatMoney(n, 'CRC').replace(/\s/g, ' ');
/** The row of the summary whose header is `label`. */
const row = (label: string) => screen.getByRole('rowheader', { name: label }).closest('tr')!;

async function fillShift(start: string, end: string, rate: string) {
  fireEvent.change(await screen.findByLabelText('Entrada'), { target: { value: start } });
  fireEvent.change(screen.getByLabelText('Salida'), { target: { value: end } });
  fireEvent.change(screen.getByLabelText('Salario por hora'), { target: { value: rate } });
}

describe('<CalculatorScreen> Calculadora de jornada (Salarios Jornadas sheet, B53:D62)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('shows the summary of 13:00–00:00 at ₡2 000 and doubles it on a holiday', async () => {
    const fetch = vi.fn(async () =>
      Response.json({ today: '2026-03-02', policy: { ...policy, hourlyRateBasis: 'jornada' } }),
    );
    vi.stubGlobal('fetch', fetch);
    render(<CalculatorScreen />, { wrapper: queryWrapper().wrapper });

    await fillShift('13:00', '00:00', '2000');
    expect(fetch).toHaveBeenCalledWith('/api/planilla/calculadora', expect.anything());
    expect(row('Inicio de jornada')).toHaveTextContent('13:00');
    expect(row('Fin de jornada')).toHaveTextContent('00:00');
    expect(row('Total de horas')).toHaveTextContent('11');
    expect(row('Horas regulares')).toHaveTextContent('6');
    expect(row('Horas regulares')).toHaveTextContent(crc(16000));
    expect(row('Horas extras')).toHaveTextContent('5');
    expect(row('Horas extras')).toHaveTextContent(crc(20000));
    expect(row('Horas en horario nocturno')).toHaveTextContent('5');
    expect(row('Tipo de jornada')).toHaveTextContent('Nocturna');
    expect(row('Feriado')).toHaveTextContent('No');
    expect(row('Salario base por hora')).toHaveTextContent(crc(2000));
    expect(row('Total')).toHaveTextContent(crc(36000));

    fireEvent.click(screen.getByLabelText('Es feriado'));
    expect(row('Feriado')).toHaveTextContent('Sí');
    expect(row('Total')).toHaveTextContent(crc(72000));
  });

  it('shows no summary until the times and the hourly rate are filled in', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ today: '2026-03-02', policy })));
    render(<CalculatorScreen />, { wrapper: queryWrapper().wrapper });

    fireEvent.change(await screen.findByLabelText('Entrada'), { target: { value: '13:00' } });
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });
});
