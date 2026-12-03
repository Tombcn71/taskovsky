'use client';

import { ClerkProvider } from '@clerk/nextjs';
import { nlNL, plPL } from '@clerk/localizations';
import { useEffect, useState, type ReactNode } from 'react';
import { CLERK_ON } from '@/lib/clerk-config';

/** Clerk in de kleuren en taal van taskovsky (brandbook v1.1). Zonder sleutels doet dit niets. */
export default function AuthProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<'pl' | 'nl'>('pl');

  useEffect(() => {
    const read = () => {
      try {
        const saved = localStorage.getItem('tk-lang');
        if (saved === 'pl' || saved === 'nl') setLang(saved);
      } catch {}
    };
    read();
    window.addEventListener('tk-lang-change', read);
    window.addEventListener('storage', read);
    return () => {
      window.removeEventListener('tk-lang-change', read);
      window.removeEventListener('storage', read);
    };
  }, []);

  if (!CLERK_ON) return <>{children}</>;

  return (
    <ClerkProvider
      localization={lang === 'nl' ? nlNL : plPL}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      signInFallbackRedirectUrl="/app"
      signUpFallbackRedirectUrl="/app"
      appearance={{
        variables: { colorPrimary: '#6d28d9', borderRadius: '8px', fontFamily: 'var(--font-inter), system-ui, sans-serif' },
      }}
    >
      {children}
    </ClerkProvider>
  );
}
