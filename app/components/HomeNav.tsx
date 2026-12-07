'use client';

import { useState } from 'react';
import type { Lang } from '../i18n';

/** Menu van de homepage: naar de blokken op de pagina. Op de telefoon achter een hamburgerknop. */
const ITEMS: { href: string; label: Record<Lang, string> }[] = [
  { href: '#functies', label: { nl: 'Functies', pl: 'Funkcje', en: 'Features' } },
  { href: '#ai', label: { nl: 'AI', pl: 'AI', en: 'AI' } },
  { href: '#werkstroom', label: { nl: 'Werkstroom', pl: 'Przebieg pracy', en: 'Workflow' } },
  { href: '#prijzen', label: { nl: 'Prijzen', pl: 'Cennik', en: 'Pricing' } },
];

/** Rustig naar een blok schuiven (zachte start en landing). Scrollt de bezoeker zelf, dan stoppen we. */
function glide(hash: string) {
  const el = document.querySelector(hash);
  if (!el) return;
  const from = window.scrollY;
  const to = Math.min(el.getBoundingClientRect().top + from - 16, document.documentElement.scrollHeight - window.innerHeight);
  history.replaceState(null, '', hash);
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return window.scrollTo(0, to);
  const duration = 1600;
  let start = 0;
  let stop = false;
  const cancel = () => (stop = true);
  window.addEventListener('wheel', cancel, { once: true, passive: true });
  window.addEventListener('touchstart', cancel, { once: true, passive: true });
  const step = (now: number) => {
    if (stop) return;
    start ||= now;
    const p = Math.min(1, (now - start) / duration);
    const eased = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    window.scrollTo(0, from + (to - from) * eased);
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export default function HomeNav({ lang }: { lang: Lang }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="hm-burger" aria-expanded={open} aria-controls="hm-nav" aria-label="Menu" onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d={open ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h16M4 17h16'} />
        </svg>
      </button>
      <nav id="hm-nav" className={open ? 'hm-nav open' : 'hm-nav'}>
        {ITEMS.map((i) => (
          <a
            key={i.href}
            href={i.href}
            onClick={(e) => {
              e.preventDefault();
              setOpen(false);
              glide(i.href);
            }}
          >
            {i.label[lang]}
          </a>
        ))}
      </nav>
    </>
  );
}
