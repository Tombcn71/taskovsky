import type { Metadata } from 'next';
import { Inter, Manrope } from 'next/font/google';
import './globals.css';
import AuthProvider from './components/AuthProvider';

// Brandbook: Manrope voor merk en marketing, Inter voor de applicatie.
const inter = Inter({ subsets: ['latin', 'latin-ext'], variable: '--font-inter' });
const manrope = Manrope({ subsets: ['latin', 'latin-ext'], weight: ['600', '700', '800'], variable: '--font-manrope' });

export const metadata: Metadata = {
  title: 'TASKOVSKY – wkrótce / binnenkort',
  description: 'Zadania, zgłoszenia i projekty w jednym miejscu. Zapisz się, a damy Ci znać, gdy wystartujemy.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pl" className={`${inter.variable} ${manrope.variable}`}>
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
