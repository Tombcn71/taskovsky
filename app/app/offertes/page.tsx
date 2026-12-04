'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useWorkspace } from '../lib/store';
import type { Quote } from '../lib/types';
import { newQuote } from '../lib/quotes';
import { t } from '../lib/i18n';
import { Done, Modal, PageHead, StartCard, formatDate } from '../components/ui';

/** Offertes voor klanten van het kantoor (punt 7); niet het abonnement op taskovsky. */
export default function Offertes() {
  const { ws, space, update, uid, customerName } = useWorkspace();
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [kind, setKind] = useState<Quote['kind']>('abonnement');
  const [customerId, setCustomerId] = useState('');

  function create() {
    if (!customerId || !space) return;
    const q = newQuote(uid(), space.id, customerId, kind, ws.quotes ?? []);
    update((w) => ({ ...w, quotes: [q, ...(w.quotes ?? [])] }), `Offerte aangemaakt: ${q.number}`);
    router.push(`/app/offertes/${q.id}`);
  }

  const list = (ws.quotes ?? []).filter((q) => q.spaceId === space?.id);
  return (
    <>
      <PageHead
        title={t('Offertes')}
        space={space?.name}
        sub={t('Offertes voor je klanten: een abonnement of een eenmalige dienst. De klant accepteert en tekent online.')}
        action={
          <button className="tk-btn primary" onClick={() => setCreating(true)} disabled={ws.customers.length === 0}>
            {t('+ Offerte')}
          </button>
        }
      />
      {ws.customers.length === 0 ? (
        <StartCard
          title={t('Maak eerst een klant')}
          text={t('Een offerte haalt de gegevens en de taal van de klantkaart op.')}
          action={
            <Link className="tk-btn primary" href="/app/klanten">
              {t('Naar klanten')}
            </Link>
          }
        />
      ) : list.length === 0 ? (
        <StartCard
          title={t('Nog geen offertes')}
          action={
            <button className="tk-btn primary" onClick={() => setCreating(true)}>
              {t('+ Offerte')}
            </button>
          }
        />
      ) : (
        <section className="tk-card">
          <ul className="tk-list">
            {list.map((q) => (
              <li key={q.id}>
                <Link href={`/app/offertes/${q.id}`}>
                  <strong>
                    {q.number} · {q.title}
                  </strong>
                  <small>
                    {customerName(q.customerId)} · {t(q.kind === 'abonnement' ? 'Abonnement' : 'Eenmalige dienst')} · {formatDate(q.createdAt)}
                  </small>
                </Link>
                {q.status === 'geaccepteerd' ? (
                  <Done>{t('Geaccepteerd')}</Done>
                ) : (
                  <span className={q.status === 'verzonden' ? 'tk-pill s-bezig' : 'tk-pill'}>{t(q.status === 'verzonden' ? 'Verzonden' : 'Concept')}</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <Modal open={creating} title={t('Nieuwe offerte')} onClose={() => setCreating(false)}>
        <div className="tk-form">
          <div className="tk-switch">
            <button className={kind === 'abonnement' ? 'active' : ''} onClick={() => setKind('abonnement')}>
              {t('Abonnement')}
            </button>
            <button className={kind === 'eenmalig' ? 'active' : ''} onClick={() => setKind('eenmalig')}>
              {t('Eenmalige dienst')}
            </button>
          </div>
          <label>
            {t('Klant')}
            <select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
              <option value="">{t('— Kies —')}</option>
              {ws.customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <button className="tk-btn primary" onClick={create} disabled={!customerId}>
            {t('Aanmaken')}
          </button>
        </div>
      </Modal>
    </>
  );
}
