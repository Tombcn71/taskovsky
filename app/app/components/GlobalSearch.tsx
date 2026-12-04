'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useWorkspace } from '../lib/store';
import { t } from '../lib/i18n';
import { Icon } from '@/app/components/icons';

interface Hit {
  group: string;
  label: string;
  sub: string;
  href: string;
}

/** Eén zoekbalk voor klanten, projecten, tickets, taken, documenten en offertes (⌘K). */
export default function GlobalSearch() {
  const { ws, customerFor, clientName } = useWorkspace();
  const router = useRouter();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        input.current?.focus();
        setOpen(true);
      }
    };
    const click = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    window.addEventListener('keydown', key);
    document.addEventListener('mousedown', click);
    return () => {
      window.removeEventListener('keydown', key);
      document.removeEventListener('mousedown', click);
    };
  }, []);

  const term = q.trim().toLowerCase();
  const has = (...v: (string | undefined)[]) => v.some((x) => x?.toLowerCase().includes(term));
  const hits: Hit[] =
    term.length < 2
      ? []
      : [
          ...ws.customers.filter((c) => has(c.name, c.contact, c.kvk, c.bsn, c.email, c.city)).slice(0, 5).map((c) => ({ group: t('Klanten'), label: c.name, sub: [c.contact, c.city].filter(Boolean).join(' · '), href: `/app/klanten/${c.id}` })),
          ...ws.clients.filter((p) => has(p.name)).slice(0, 4).map((p) => ({ group: t('Projecten'), label: p.name, sub: customerFor({ clientId: p.id })?.name ?? '', href: `/app/projecten/${p.id}` })),
          ...ws.tickets.filter((x) => has(x.subject, x.message)).slice(0, 5).map((x) => ({ group: t('Tickets'), label: x.subject, sub: customerFor(x)?.name ?? t('Nog niet gekoppeld'), href: `/app/tickets/${x.id}` })),
          ...ws.tasks.filter((x) => has(x.title)).slice(0, 4).map((x) => ({ group: t('Taken'), label: x.title, sub: [customerFor(x)?.name, x.clientId && clientName(x.clientId)].filter(Boolean).join(' · '), href: x.clientId ? `/app/projecten/${x.clientId}` : '/app/taken' })),
          ...ws.docs
            .filter((d) => has(ws.templates.find((x) => x.id === d.templateId)?.name, customerFor(d)?.name))
            .slice(0, 4)
            .map((d) => ({ group: t('Documenten'), label: ws.templates.find((x) => x.id === d.templateId)?.name ?? t('Document'), sub: customerFor(d)?.name ?? '', href: `/app/documenten/${d.id}` })),
          ...(ws.quotes ?? [])
            .filter((x) => has(x.number, x.title))
            .slice(0, 4)
            .map((x) => ({ group: t('Offertes'), label: `${x.number} · ${x.title}`, sub: ws.customers.find((c) => c.id === x.customerId)?.name ?? '', href: `/app/offertes/${x.id}` })),
        ];

  function go(h: Hit) {
    setOpen(false);
    setQ('');
    router.push(h.href);
  }

  return (
    <div className="tk-search-box" ref={box}>
      <Icon d="M21 21l-4.3-4.3M11 18a7 7 0 100-14 7 7 0 000 14z" size={16} />
      <input
        ref={input}
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
          setActive(0);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') return setOpen(false);
          if (e.key === 'ArrowDown') setActive((a) => Math.min(a + 1, hits.length - 1));
          if (e.key === 'ArrowUp') setActive((a) => Math.max(a - 1, 0));
          if (e.key === 'Enter' && hits[active]) go(hits[active]);
        }}
        placeholder={t('Zoek klant, ticket, document…')}
        aria-label={t('Zoeken')}
      />
      <kbd>⌘K</kbd>
      {open && term.length >= 2 && (
        <div className="tk-search-results">
          {hits.length === 0 ? (
            <p className="tk-muted">{t('Niets gevonden.')}</p>
          ) : (
            hits.map((h, i) => (
              <div key={`${h.href}-${i}`}>
                {(i === 0 || hits[i - 1].group !== h.group) && <p className="tk-search-group">{h.group}</p>}
                <button className={i === active ? 'active' : ''} onMouseEnter={() => setActive(i)} onClick={() => go(h)}>
                  <strong>{h.label}</strong>
                  {h.sub && <small>{h.sub}</small>}
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
