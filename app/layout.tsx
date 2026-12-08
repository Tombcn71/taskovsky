import type { Metadata } from 'next';
import { Caveat, Inter, Manrope } from 'next/font/google';
import './globals.css';
import AuthProvider from './components/AuthProvider';

// Brandbook: Manrope voor merk en marketing, Inter voor de applicatie.
const inter = Inter({ subsets: ['latin', 'latin-ext'], variable: '--font-inter' });
// handschriftletter voor een getypte handtekening op offertes
const caveat = Caveat({ subsets: ['latin', 'latin-ext'], weight: ['600'], variable: '--font-hand' });
const manrope = Manrope({ subsets: ['latin', 'latin-ext'], weight: ['600', '700', '800'], variable: '--font-manrope' });

export const metadata: Metadata = {
  // op de iPhone: als app op het beginscherm, met eigen icoon en zonder adresbalk
  appleWebApp: { capable: true, title: 'taskovsky', statusBarStyle: 'default' },
  icons: { apple: '/apple-touch-icon.png' },
  title: 'TASKOVSKY – wkrótce / binnenkort',
  description: 'Zadania, zgłoszenia i projekty w jednym miejscu. Zapisz się, a damy Ci znać, gdy wystartujemy.',
};

export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' as const, themeColor: '#ffffff' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pl" className={`${inter.variable} ${manrope.variable} ${caveat.variable}`}>
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
