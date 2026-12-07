import { act, render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UpdateRoot } from '@/components/update-root';
import { reload } from '@/lib/reload';
import { requestUpdateCheck } from '@/lib/update';

const nav = vi.hoisted(() => ({ path: '/' }));
vi.mock('next/navigation', () => ({ usePathname: () => nav.path }));
vi.mock('@/lib/reload', () => ({ reload: vi.fn() }));

const RUNNING = 'running-build';
let visibility: DocumentVisibilityState = 'visible';

function deployed(build: string | Error) {
  global.fetch = vi.fn(() =>
    build instanceof Error ? Promise.reject(build) : Promise.resolve(Response.json({ build })),
  ) as typeof fetch;
}

async function setVisibility(state: DocumentVisibilityState) {
  visibility = state;
  await act(async () => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
}
const toBackground = () => setVisibility('hidden');
const toForeground = () => setVisibility('visible');

function navigate(rerender: (ui: React.ReactElement) => void, path: string) {
  nav.path = path;
  rerender(<UpdateRoot />);
}

describe('<UpdateRoot>', () => {
  beforeEach(() => {
    vi.stubEnv('APP_BUILD_ID', RUNNING);
    vi.mocked(reload).mockClear();
    nav.path = '/';
    visibility = 'visible';
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => visibility });
  });

  it('does nothing when the deployed build is the running one', async () => {
    deployed(RUNNING);
    render(<UpdateRoot />);
    await toBackground();
    await toForeground();
    expect(fetch).toHaveBeenCalledWith('/version.json', { cache: 'no-store' });
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(reload).not.toHaveBeenCalled();
  });

  it('going to the background on Inicio reloads into a new build while hidden', async () => {
    deployed('new-build');
    render(<UpdateRoot />);
    await toBackground();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('never reloads on resume, so opening stays fast; it waits for the next background', async () => {
    deployed('new-build');
    render(<UpdateRoot />);
    await toForeground();
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(reload).not.toHaveBeenCalled();
    await toBackground();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('on another page it never reloads, and applies on the next navigation to Inicio', async () => {
    deployed('new-build');
    nav.path = '/horas';
    const { rerender } = render(<UpdateRoot />);
    await toBackground();
    await toForeground();
    expect(reload).not.toHaveBeenCalled();
    navigate(rerender, '/trabajos');
    expect(reload).not.toHaveBeenCalled();
    navigate(rerender, '/');
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('keeps the running version when offline', async () => {
    deployed(new Error('offline'));
    const { rerender } = render(<UpdateRoot />);
    await toBackground();
    await toForeground();
    navigate(rerender, '/horas');
    navigate(rerender, '/');
    expect(reload).not.toHaveBeenCalled();
  });

  it('checks when a screen asks, and still applies only on Inicio', async () => {
    deployed('new-build');
    nav.path = '/planilla';
    const { rerender } = render(<UpdateRoot />);
    await act(async () => {
      requestUpdateCheck();
    });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(reload).not.toHaveBeenCalled();
    navigate(rerender, '/');
    expect(reload).toHaveBeenCalledTimes(1);
  });
});
