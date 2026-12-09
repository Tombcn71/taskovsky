'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useStore, useWorkspace } from '../lib/store';
import { restrictWorkspace } from '../lib/access';
import { byUrgency, daysLeft, isNew, isUrgent } from '../lib/urgency';
import type { Ticket } from '../lib/types';
import { t } from '../lib/i18n';
import VoiceTicket from './VoiceTicket';

/** Het overzicht op de telefoon: zien, antwoorden en toewijzen. Alle spaces bij elkaar. */
export default function MobileHome() {
  const { ws: full } = useStore();
  const { me, isOwner, update } = useWorkspace();
  const [open, setOpen] = useState('');
  if (!full) return null;
  const all = restrictWorkspace(full, me);
  const tickets = all.tickets.filter((x) => x.status !== 'afgehandeld').sort(byUrgency);
  const team = all.members.filter((m) => m.status === 'actief');

  const spaceOf = (x: Ticket) => all.customers.find((c) => c.id === x.customerId)?.spaceId ?? all.clients.find((p) => p.id === x.clientId)?.spaceId;
  const assign = (id: string, member: string) =>
    update((w) => ({ ...w, tickets: w.tickets.map((x) => (x.id === id ? { ...x, assigneeId: member || undefined, seenAt: member === me.id ? (x.seenAt ?? new Date().toISOString()) : undefined } : x)) }), 'Tickets toegewezen');

  const card = (x: Ticket, withAssign = false) => {
    const d = daysLeft(x);
    const space = all.spaces.find((s) => s.id === spaceOf(x));
    const customer = all.customers.find((c) => c.id === x.customerId);
    return (
      <li key={x.id} className={isUrgent(x) ? 'tk-mcard urgent' : 'tk-mcard'}>
        {/* eerst naar de space van dit ticket, anders kan het ticket niet worden getoond */}
        <Link href={`/app/tickets/${x.id}`} onClick={() => space && update((w) => ({ ...w, currentSpaceId: space.id }))}>
          <small>{[customer?.name, space?.name].filter(Boolean).join(' · ') || '—'}</small>
          <strong>{x.subject}</strong>
          <span>
            {d !== null && <em className={d <= 3 ? 'late' : ''}>{d < 0 ? t('{n} dagen te laat', { n: -d }) : d === 0 ? t('Vandaag') : t('nog {n} dagen', { n: d })}</em>}
            {isNew(x) && <em>{t('Nieuw')}</em>}
          </span>
        </Link>
        {withAssign && (
          <select value="" onChange={(e) => assign(x.id, e.target.value)} aria-label={t('Toewijzen aan')}>
            <option value="">{t('Toewijzen aan')}…</option>
            {team.map((m) => (
              <option key={m.id} value={m.id}>
                {m.id === me.id ? t('Mij') : m.name}
              </option>
            ))}
          </select>
        )}
      </li>
    );
  };

  const mine = tickets.filter((x) => x.assigneeId === me.id);
  const unassigned = tickets.filter((x) => !x.assigneeId);

  return (
    <div className="tk-mhome">
      <h1>{t('Goedemorgen, {name}', { name: me.name.split(/[ @]/)[0] })}</h1>
      <VoiceTicket />
      <Link href="/app/secretariaat" className="tk-btn outline tk-mphoto">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 100-8 4 4 0 000 8z" />
        </svg>
        {t('Brief fotograferen')}
      </Link>

      {isOwner && unassigned.length > 0 && (
        <section>
          <h2>
            {t('Open tickets')} <b>{unassigned.length}</b>
          </h2>
          <ul>{unassigned.map((x) => card(x, true))}</ul>
        </section>
      )}

      <section>
        <h2>
          {t('Mijn tickets')} <b>{mine.length}</b>
        </h2>
        {mine.length === 0 ? <p className="tk-muted">{t('Niets. Alles loopt.')}</p> : <ul>{mine.map((x) => card(x))}</ul>}
      </section>

      {isOwner && team.some((m) => m.id !== me.id) && (
        <section>
          <h2>{t('Team tickets')}</h2>
          {team
            .filter((m) => m.id !== me.id)
            .map((m) => {
              const list = tickets.filter((x) => x.assigneeId === m.id);
              const late = list.filter(isUrgent).length;
              return (
                <div key={m.id} className="tk-mmember">
                  <button type="button" aria-expanded={open === m.id} onClick={() => setOpen(open === m.id ? '' : m.id)}>
                    <span>{m.name}</span>
                    {late > 0 && <em>{t('{n} dringend', { n: late })}</em>}
                    <b>{list.length}</b>
                  </button>
                  {open === m.id && <ul>{list.map((x) => card(x, true))}</ul>}
                </div>
              );
            })}
        </section>
      )}
    </div>
  );
}
