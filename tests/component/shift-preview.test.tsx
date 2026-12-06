import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ShiftPreview } from '@/app/(app)/horas/shift-preview';
import { policy } from '../unit/payroll/fixtures';

describe('ShiftPreview (PR-002, Q2.3)', () => {
  it('shows a night shift that crosses midnight into a holiday', () => {
    render(
      <ShiftPreview
        input={{ workDate: '2026-04-30', startTime: '20:00', endTime: '04:00', breakMinutes: 0, hours: null }}
        policy={policy}
        holidays={[{ date: '2026-05-01', name: 'Día del Trabajador', isMandatoryPaid: true }]}
      />,
    );
    expect(screen.getByText('nocturna')).toBeInTheDocument();
    expect(screen.getByText('2 h extra')).toBeInTheDocument();
    expect(screen.getByText(/termina al día siguiente/)).toBeInTheDocument();
    expect(screen.getByText(/Feriado: Día del Trabajador/)).toBeInTheDocument();
  });

  it('renders nothing until both times are set', () => {
    const { container } = render(
      <ShiftPreview input={{ workDate: '2026-03-02', startTime: '07:00', endTime: null, breakMinutes: 0, hours: null }} policy={policy} holidays={[]} />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
