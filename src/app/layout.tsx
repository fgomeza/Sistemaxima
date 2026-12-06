import type { Metadata, Viewport } from 'next';
import { UpdateRoot } from '@/components/update-root';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Sistemaxima', template: '%s · Sistemaxima' },
  description: 'Sistema administrativo de Innovaxima S.A.',
  robots: { index: false, follow: false },
  icons: { icon: '/icon-192.png', apple: '/apple-touch-icon.png' },
  // Added to the home screen on iPhone/iPad, it opens without Safari's URL bar.
  appleWebApp: { capable: true, title: 'Sistemaxima', statusBarStyle: 'default' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0f766e',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CR" className="h-full">
      <body className="min-h-full">
        <UpdateRoot />
        {children}
      </body>
    </html>
  );
}
