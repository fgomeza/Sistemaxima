import { QueryClient } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { JobList } from '@/components/jobs/job-list';
import { queryWrapper } from './query-wrapper';

// Q9.4: screens show times in the signed-in user's format (from the session view), 24 h by default.

const job = {
  id: 'j1',
  title: 'Limpieza de bodega',
  status: 'programado',
  scheduled_date: '2026-11-24',
  start_time: '19:00:00',
  amount: null,
  currency: 'CRC',
  client: { id: 'c1', name: 'Planta Norte' },
  end_client: null,
};

function withSession(timeFormat?: '24h' | '12h') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  if (timeFormat) client.setQueryData(['session'], { personName: 'Fran', email: null, timeFormat });
  return queryWrapper(client).wrapper;
}

describe('Q9.4 times on screen follow the user format', () => {
  it('12 h shows 7:00 PM', () => {
    render(<JobList jobs={[job]} />, { wrapper: withSession('12h') });
    expect(screen.getByText(/7:00 PM/)).toBeInTheDocument();
  });

  it('24 h shows 19:00', () => {
    render(<JobList jobs={[job]} />, { wrapper: withSession('24h') });
    expect(screen.getByText(/19:00/)).toBeInTheDocument();
  });
});
