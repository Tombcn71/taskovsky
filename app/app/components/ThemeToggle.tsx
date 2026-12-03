'use client';

import { useEffect, useState } from 'react';
import { Icon } from '@/app/components/icons';
import { t } from '../lib/i18n';

type Theme = 'light' | 'dark';
const KEY = 'tk-theme';

const SUN = 'M12 4V2M12 22v-2M4.9 4.9L3.5 3.5M20.5 20.5l-1.4-1.4M4 12H2M22 12h-2M4.9 19.1l-1.4 1.4M20.5 3.5l-1.4 1.4M12 17a5 5 0 100-10 5 5 0 000 10z';
const MOON = 'M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z';

function systemTheme(): Theme {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** Zet het opgeslagen thema op <html>; zonder keuze volgt de app het systeem. */
export function useApplyStoredTheme() {
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved === 'light' || saved === 'dark') document.documentElement.dataset.theme = saved;
    } catch {}
    return () => {
      delete document.documentElement.dataset.theme;
    };
  }, []);
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>('light');

  useEffect(() => {
    const attr = document.documentElement.dataset.theme;
    setTheme(attr === 'light' || attr === 'dark' ? attr : systemTheme());
  }, []);

  function toggle() {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(KEY, next);
    } catch {}
    setTheme(next);
  }

  return (
    <button className="tk-theme-btn" onClick={toggle} aria-label={t(theme === 'dark' ? 'Lichte modus' : 'Donkere modus')} title={t(theme === 'dark' ? 'Lichte modus' : 'Donkere modus')}>
      <Icon d={theme === 'dark' ? SUN : MOON} size={18} />
    </button>
  );
}
