'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useWorkspace } from '../lib/store';
import type { TicketStatus } from '../lib/types';
import { t } from '../lib/i18n';
import { byUrgency, isNew, isUrgent } from '../lib/urgency';
import { TicketForm } from '../components/forms';
import TicketRow from '../components/TicketRow';
import { Empty, Modal, PageHead, StartCard, ticketLabel } from '../components/ui';

type Quick = 'alle' | 'nieuw' | 'urgent' | 'mijn';

/** Alle tickets van alle klanten in deze space. */
export default function Tickets() {
  const { ws, space, me, customerFor } = useWorkspace();
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [quick, setQuick] = useState<Quick>('alle');
  const [status, setStatus] = useState<TicketStatus | 'open-all'>('open-all');
  const [customer, setCustomer] = useState('');

  const unlinked = ws.tickets.filter((x) => !customerFor(x) && x.status !== 'afgehandeld');
  const list = ws.tickets
    .filter((x) => customerFor(x))
    .filter((x) => (status === 'open-all' ? x.status !== 'afgehandeld' : x.status === status))
    .filter((x) => (quick === 'nieuw' ? isNew(x) : quick === 'urgent' ? isUrgent(x) : quick === 'mijn' ? x.assigneeId === me.id : true))
    .filter((x) => !customer || customerFor(x)?.id === customer)
    .sort(byUrgency);

  return (
    <>
      <PageHead
        title={t('Tickets')}
        space={space?.name}
        sub={t('Vragen en documenten van klanten.')}
        action={
          <button className="tk-btn primary" onClick={() => setAdding(true)} disabled={ws.customers.length === 0}>
            {t('+ Ticket')}
          </button>
        }
      />

      {unlinked.length > 0 && (
        <section className="tk-card tk-unlinked">
          <h2>
            {t('Nog niet gekoppeld')} <span className="tk-count">{unlinked.length}</span>
          </h2>
          <p className="tk-muted tk-card-sub">{t('Binnengekomen zonder bekende klant. Open het ticket en kies de klant.')}</p>
          <ul className="tk-list">
            {unlinked.sort(byUrgency).map((x) => (
              <TicketRow key={x.id} ticket={x} />
            ))}
          </ul>
        </section>
      )}

      {ws.customers.length === 0 && ws.tickets.length === 0 ? (
        <StartCard title={t('Maak eerst een klant')} text={t('Elk ticket hoort bij een klant.')} />
      ) : (
        <>
          <div className="tk-filters">
            <div className="tk-switch">
              {(['alle', 'nieuw', 'urgent', 'mijn'] as Quick[]).map((q) => (
                <button key={q} className={quick === q ? 'active' : ''} onClick={() => setQuick(q)}>
                  {t(q === 'alle' ? 'Alle' : q === 'nieuw' ? 'Nieuw' : q === 'urgent' ? 'Urgent' : 'Mijn tickets')}
                </button>
              ))}
            </div>
            <select value={customer} onChange={(e) => setCustomer(e.target.value)} aria-label={t('Klant')}>
              <option value="">{t('Alle klanten')}</option>
              {ws.customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select value={status} onChange={(e) => setStatus(e.target.value as TicketStatus | 'open-all')} aria-label={t('Status')}>
              <option value="open-all">{t('Alle open tickets')}</option>
              {(['open', 'bezig', 'wachten', 'afgehandeld'] as TicketStatus[]).map((s) => (
                <option key={s} value={s}>
                  {ticketLabel(s)}
                </option>
              ))}
            </select>
          </div>
          <section className="tk-card">
            {list.length === 0 ? (
              <Empty>{t('Geen tickets.')}</Empty>
            ) : (
              <ul className="tk-list">
                {list.map((x) => (
                  <TicketRow key={x.id} ticket={x} />
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      <Modal open={adding} title={t('Nieuw ticket')} onClose={() => setAdding(false)}>
        <TicketForm customerId={customer || undefined} onDone={(id) => router.push(`/app/tickets/${id}`)} />
      </Modal>
    </>
  );
}
