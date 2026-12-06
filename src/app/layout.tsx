import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Sistemaxima', template: '%s · Sistemaxima' },
  description: 'Sistema administrativo de Innovaxima S.A.',
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0f766e',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CR" className="h-full">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
