import type { MetadataRoute } from 'next';

// Installed to the home screen, the app opens without the browser's URL bar. Standalone keeps
// the phone's status bar (time, battery) visible, which suits an admin app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Sistemaxima',
    short_name: 'Sistemaxima',
    description: 'Sistema administrativo de Innovaxima S.A.',
    lang: 'es-CR',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'any',
    background_color: '#f8fafc',
    theme_color: '#0f766e',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
