'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useWorkspace } from '../lib/store';
import type { Ticket, TicketStatus } from '../lib/types';
import { t } from '../lib/i18n';
import { byUrgency, daysLeft, isNew, isUrgent } from '../lib/urgency';
import { ticketLabel } from './ui';

const COLUMNS: TicketStatus[] = ['open', 'bezig', 'wachten'];

const initials = (name: string) =>
  name
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

/** Bord in de stijl van Trello: een kolom per status, kaarten te slepen en helemaal aan te klikken. */
export default function Board({ tickets }: { tickets: Ticket[] }) {
  const { customerFor, memberName, update } = useWorkspace();
  const [over, setOver] = useState<TicketStatus | null>(null);

  const move = (id: string, status: TicketStatus) => {
    const x = tickets.find((k) => k.id === id);
    if (!x || x.status === status) return;
    update(
      (w) => ({ ...w, tickets: w.tickets.map((k) => (k.id === id ? { ...k, status, seenAt: k.seenAt ?? new Date().toISOString() } : k)) }),
      `Ticketstatus → ${ticketLabel(status)}: ${x.subject}`,
    );
  };

  return (
    <div className="tk-board">
      {COLUMNS.map((status) => {
        const cards = tickets.filter((x) => x.status === status).sort(byUrgency);
        return (
          <section
            key={status}
            className={over === status ? 'tk-col over' : 'tk-col'}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(status);
            }}
            onDragLeave={() => setOver(null)}
            onDrop={(e) => {
              e.preventDefault();
              setOver(null);
              move(e.dataTransfer.getData('text/plain'), status);
            }}
          >
            <h2>
              {ticketLabel(status)} <span className="tk-count">{cards.length}</span>
            </h2>
            <div className="tk-col-cards">
              {cards.length === 0 && <p className="tk-block-none">{t('Geen tickets')}</p>}
              {cards.map((x) => {
                const d = daysLeft(x);
                return (
                  <Link key={x.id} href={`/app/tickets/${x.id}`} className={isUrgent(x) ? 'tk-card-t urgent' : 'tk-card-t'} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', x.id)}>
                    <span className="tk-card-customer">{customerFor(x)?.name ?? t('Nog niet gekoppeld')}</span>
                    <strong>{x.subject}</strong>
                    <span className="tk-card-foot">
                      {isNew(x) && <span className="tk-tag new">{t('Nieuw')}</span>}
                      {d !== null && <span className={d < 0 ? 'tk-due late' : d <= 3 ? 'tk-due soon' : 'tk-due'}>{d < 0 ? t('{n} dagen te laat', { n: -d }) : d === 0 ? t('vandaag') : t('nog {n} dagen', { n: d })}</span>}
                      {x.assigneeId && (
                        <span className="tk-avatar" title={memberName(x.assigneeId)}>
                          {initials(memberName(x.assigneeId))}
                        </span>
                      )}
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
