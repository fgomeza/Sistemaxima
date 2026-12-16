import { act, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { usePreloadSections } from '@/hooks/queries';
import { makeQueryClient } from '@/lib/query-client';
import { queryWrapper } from './query-wrapper';

const router = vi.hoisted(() => ({ prefetch: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const SECTIONS = ['/', '/horas', '/trabajos', '/planilla', '/cotizaciones', '/clientes', '/personas', '/empresa', '/configuracion'];

function Preloader() {
  usePreloadSections();
  return null;
}

describe('usePreloadSections: every main page ready before the first click', () => {
  let fetch: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    router.prefetch.mockReset();
    fetch = vi.fn(async () => Response.json({}));
    vi.stubGlobal('fetch', fetch);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('prefetches the full route of every nav section, visible or not', async () => {
    render(<Preloader />, { wrapper: queryWrapper().wrapper });
    await waitFor(() => expect(router.prefetch).toHaveBeenCalledTimes(SECTIONS.length));
    for (const href of SECTIONS) expect(router.prefetch).toHaveBeenCalledWith(href, { kind: 'full' });
  });

  it('loads no screen data at startup: each screen fetches its own when visited (or hovered)', async () => {
    render(<Preloader />, { wrapper: queryWrapper().wrapper });
    await waitFor(() => expect(router.prefetch).toHaveBeenCalledTimes(SECTIONS.length));
    expect(fetch).not.toHaveBeenCalled();
  });

  it('prefetches the pages again when the app comes back to the foreground', async () => {
    render(<Preloader />, { wrapper: queryWrapper(makeQueryClient()).wrapper });
    await waitFor(() => expect(router.prefetch).toHaveBeenCalledTimes(SECTIONS.length));
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await waitFor(() => expect(router.prefetch).toHaveBeenCalledTimes(SECTIONS.length * 2));
    expect(fetch).not.toHaveBeenCalled();
  });
});
