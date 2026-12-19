import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AccessPanel } from '@/app/(app)/personas/[id]/access-panel';
import { queryWrapper } from './query-wrapper';

// AR-004 / ADR 0003: no invitation email, so no "Reenviar invitación"; the badge says whether the
// founder has signed in yet.
vi.mock('@/server/actions/people', () => ({
  grantFounderAccess: vi.fn(),
  revokeAccess: vi.fn(),
}));

describe('<AccessPanel> AR-004', () => {
  it('a founder who has not signed in yet: badge, no resend button', () => {
    render(<AccessPanel personId="p1" hasEmail hasLogin role="founder" invitePending />, { wrapper: queryWrapper().wrapper });
    expect(screen.getByText('Aún no ha entrado')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /reenviar/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Quitar acceso' })).toBeInTheDocument();
  });

  it('a founder who has signed in: no pending badge', () => {
    render(<AccessPanel personId="p1" hasEmail hasLogin role="founder" invitePending={false} />, { wrapper: queryWrapper().wrapper });
    expect(screen.queryByText('Aún no ha entrado')).not.toBeInTheDocument();
  });
});
