import { describe, expect, it } from 'vitest';
import manifest from '@/app/manifest';

describe('web app manifest', () => {
  const m = manifest();

  it('installs as a standalone Spanish app that starts on Inicio', () => {
    expect(m.display).toBe('standalone');
    expect(m.lang).toBe('es-CR');
    expect(m.start_url).toBe('/');
  });

  it('lists the 192 and 512 icons, including a maskable one', () => {
    const icons = m.icons ?? [];
    expect(icons.map((i) => i.sizes)).toEqual(expect.arrayContaining(['192x192', '512x512']));
    expect(icons.some((i) => i.purpose === 'maskable')).toBe(true);
  });
});
