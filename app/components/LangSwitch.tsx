'use client';

import { useEffect, useRef, useState } from 'react';
import { LANGS, type Lang } from '../i18n';

type Option = { code: Lang; label: string; short: string };

function Flag({ code }: { code: Lang }) {
  return <span className={`flag flag-${code}`} />;
}

export default function LangSwitch({ lang, onChange, langs = LANGS }: { lang: Lang; onChange: (l: Lang) => void; langs?: Option[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, []);

  const current = langs.find((l) => l.code === lang) ?? langs[0];

  return (
    <div className="lang" ref={ref}>
      <button className="lang-btn" onClick={() => setOpen(!open)} aria-haspopup="listbox" aria-label={current.label} title={current.label} aria-expanded={open}>
        <Flag code={lang} />
        <span className="lang-caret" aria-hidden="true" />
        <span className="sr-only">{current.label}</span>
      </button>
      {open && (
        <ul className="lang-menu" role="listbox">
          {langs.map((l) => (
            <li key={l.code}>
              <button
                role="option"
                aria-selected={l.code === lang}
                onClick={() => {
                  onChange(l.code);
                  setOpen(false);
                }}
              >
                <Flag code={l.code} /> {l.label}
                {l.code === lang && <span className="tick">✓</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
