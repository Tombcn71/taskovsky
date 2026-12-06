'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { useWorkspace } from '../lib/store';
import { t } from '../lib/i18n';
import { Modal } from './ui';
import { newSpace } from '../lib/seed';
import { useBilling } from './billing';
import { useToast } from './feedback';

/** Tabbladen met spaces (bedrijven); elke space heeft eigen projecten, taken en tickets. */
export default function SpaceTabs({ overview }: { overview: boolean }) {
  const { ws, space, me, update, uid } = useWorkspace();
  const router = useRouter();
  const pathname = usePathname();
  const [adding, setAdding] = useState(false);
  const { billing } = useBilling();
  const toast = useToast();
  const [name, setName] = useState('');

  // Blijf in hetzelfde onderdeel (bijv. Tickets); vanaf een detailpagina naar het overzicht.
  function open(id: string) {
    update((w) => ({ ...w, currentSpaceId: id }));
    const section = pathname.split('/')[2];
    router.push(section ? `/app/${section}` : '/app');
  }

  function add(e: FormEvent) {
    e.preventDefault();
    const id = uid();
    update((w) => ({ ...w, spaces: [...w.spaces, newSpace(id, name.trim(), me.id)], currentSpaceId: id }), `Space aangemaakt: ${name.trim()}`);
    setName('');
    setAdding(false);
    router.push('/app');
  }

  return (
    <>
      <div className="tk-spaces-wrap">
      {overview && <small className="tk-spaces-label">{t('Jouw spaces')}</small>}
      <nav className="tk-spaces" aria-label="Spaces">
        {ws.spaces.filter((s) => !s.inactive).map((s) => (
          <button key={s.id} className={s.id === space?.id ? 'active' : ''} onClick={() => open(s.id)}>
            {s.name}
          </button>
        ))}
        {overview && (
        <button
          className="tk-space-add"
          onClick={() =>
            billing && ws.spaces.length >= billing.spacesLimit
              ? toast(t('Je pakket heeft maximaal {n} spaces. Kies een groter pakket onder Abonnement.', { n: billing.spacesLimit }), 'error')
              : setAdding(true)
          } aria-label={t('Nieuwe space')} title={t('Nieuwe space')}>
          +
        </button>
        )}
      </nav>
      </div>
      <Modal open={adding} title={t('Nieuwe space')} onClose={() => setAdding(false)}>
        <form className="tk-form" onSubmit={add}>
          <label>
            {t('Naam space')}
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('Bijv. naam van het bedrijf')} required />
          </label>
          <button className="tk-btn primary">{t('Space aanmaken')}</button>
        </form>
      </Modal>
    </>
  );
}
