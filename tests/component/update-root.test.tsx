import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render } from '@testing-library/react';
import { UpdateRoot } from '@/components/update-root';
import { reload } from '@/lib/reload';
import { requestUpdateCheck } from '@/lib/update';

const nav = vi.hoisted(() => ({ path: '/' }));
vi.mock('next/navigation', () => ({ usePathname: () => nav.path }));
vi.mock('@/lib/reload', () => ({ reload: vi.fn() }));

const RUNNING = 'running-build';

function deployed(build: string | Error) {
  global.fetch = vi.fn(() =>
    build instanceof Error ? Promise.reject(build) : Promise.resolve(Response.json({ build })),
  ) as typeof fetch;
}

async function comeBack() {
  await act(async () => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

describe('<UpdateRoot>', () => {
  beforeEach(() => {
    vi.stubEnv('APP_BUILD_ID', RUNNING);
    vi.mocked(reload).mockClear();
    nav.path = '/';
  });

  it('does nothing when the deployed build is the running one', async () => {
    deployed(RUNNING);
    render(<UpdateRoot />);
    await comeBack();
    expect(fetch).toHaveBeenCalledWith('/version.json', { cache: 'no-store' });
    expect(reload).not.toHaveBeenCalled();
  });

  it('waits for Inicio to reload into a new build, never mid-form', async () => {
    deployed('new-build');
    nav.path = '/horas';
    const { rerender } = render(<UpdateRoot />);
    await comeBack();
    expect(reload).not.toHaveBeenCalled();
    nav.path = '/';
    rerender(<UpdateRoot />);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('reloads right away when it comes back on Inicio', async () => {
    deployed('new-build');
    render(<UpdateRoot />);
    await comeBack();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('keeps the running version when offline', async () => {
    deployed(new Error('offline'));
    render(<UpdateRoot />);
    await comeBack();
    expect(reload).not.toHaveBeenCalled();
  });

  it('checks when a screen asks, and still reloads only on Inicio', async () => {
    deployed('new-build');
    nav.path = '/planilla';
    const { rerender } = render(<UpdateRoot />);
    await act(async () => {
      requestUpdateCheck();
    });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(reload).not.toHaveBeenCalled();
    nav.path = '/';
    rerender(<UpdateRoot />);
    expect(reload).toHaveBeenCalledTimes(1);
  });
});
