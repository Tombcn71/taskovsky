'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useWorkspace } from '../lib/store';
import type { TicketStatus } from '../lib/types';
import { TicketForm } from '../components/forms';
import { Empty, Modal, PageHead, StartCard, StatusPill, formatDate, ticketLabel } from '../components/ui';
import { t } from '../lib/i18n';

export default function Tickets() {
  const { ws, space, clientName } = useWorkspace();
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [status, setStatus] = useState<TicketStatus | ''>('');

  const list = ws.tickets.filter((t) => !status || t.status === status);

  return (
    <>
      <PageHead
        title={t('Tickets')}
        space={space?.name}
        sub={t('Vragen en documenten van klanten.')}
        action={
          <button className="tk-btn primary" onClick={() => setAdding(true)} disabled={ws.clients.length === 0}>
            {t('+ Ticket')}
          </button>
        }
      />
      <div className="tk-filters">
        <select value={status} onChange={(e) => setStatus(e.target.value as TicketStatus | '')} aria-label={t('Status')}>
          <option value="">{t('Alle statussen')}</option>
          {(['open', 'bezig', 'wachten', 'afgehandeld'] as TicketStatus[]).map((s) => (
            <option key={s} value={s}>
              {ticketLabel(s)}
            </option>
          ))}
        </select>
      </div>

      <section className="tk-card">
        {ws.clients.length === 0 ? (
          <StartCard
            title={t('Maak eerst een project')}
            text={t('Elk ticket hoort bij een project.')}
            action={
              <Link className="tk-btn primary" href="/app/projecten?nieuw=1">
                {t('+ Maak je eerste project')}
              </Link>
            }
          />
        ) : ws.tickets.length === 0 ? (
          <StartCard
            title={t('Nog geen tickets')}
            text={t('Tickets zijn vragen en documenten van klanten.')}
            action={
              <button className="tk-btn primary" onClick={() => setAdding(true)}>
                {t('+ Maak een ticket')}
              </button>
            }
          />
        ) : (
          list.length === 0 && <Empty>{t('Geen tickets.')}</Empty>
        )}
        <ul className="tk-list">
          {list.map((tk) => (
            <li key={tk.id}>
              <Link href={`/app/tickets/${tk.id}`}>
                <strong>{tk.subject}</strong>
                <small>
                  {clientName(tk.clientId)} · {formatDate(tk.createdAt)}
                  {tk.attachment && ' · 📄'}
                  {tk.letters.length > 0 && ` · ${t('{n} brief', { n: tk.letters.length })}`}
                </small>
              </Link>
              <StatusPill status={tk.status} />
            </li>
          ))}
        </ul>
      </section>

      <Modal open={adding} title={t('Nieuw ticket')} onClose={() => setAdding(false)}>
        <TicketForm onDone={(id) => router.push(`/app/tickets/${id}`)} />
      </Modal>
    </>
  );
}
