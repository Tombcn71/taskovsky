'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useWorkspace } from './lib/store';
import { t } from './lib/i18n';
import QueueRow from './components/QueueRow';
import { byUrgency } from './lib/urgency';
import type { Ticket } from './lib/types';
import { StartCard } from './components/ui';
import VoiceTicket from './components/VoiceTicket';
import MobileHome from './components/MobileHome';

/** Dashboard: in één oogopslag wat nieuw is, wat urgent is, jouw werk en met welke klanten we bezig zijn. */
export default function Dashboard() {
  const { ws, me, isOwner, customerFor, update } = useWorkspace();
  const [view, setViewRaw] = useState<string>('mine');
  const [chosen, setChosen] = useState<string[]>([]);
  const [target, setTarget] = useState<string | null>(null);
  const giveTo = isOwner ? (target ?? me.id) : me.id;
  const setView = (v: string) => {
    setViewRaw(v);
    setChosen([]);
  };
  const open = ws.tickets.filter((x) => x.status !== 'afgehandeld');
  const byDue = (a: Ticket, b: Ticket) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999') || b.createdAt.localeCompare(a.createdAt);
  const unassigned = open.filter((x) => !x.assigneeId).sort(byUrgency);
  const list = view === 'open' ? unassigned : open.filter((x) => x.assigneeId === (view === 'mine' ? me.id : view)).sort(byDue);
  const team = ws.members.filter((m) => m.status === 'actief' && m.id !== me.id);
  const assign = () => {
    const ids = new Set(chosen);
    update((w) => ({ ...w, tickets: w.tickets.map((k) => (ids.has(k.id) ? { ...k, assigneeId: giveTo, seenAt: k.seenAt ?? new Date().toISOString() } : k)) }), 'Tickets toegewezen');
    setChosen([]);
  };
  const today = new Date().toISOString().slice(0, 10);
  const checks = open.filter((x) => x.status === 'wachten' && x.followUpDate && x.followUpDate <= today);
  const ready = open.filter((x) => (x.checklist ?? []).length > 0 && (x.checklist ?? []).every((c) => c.file));
  const attention = ws.tickets.filter((x) => x.attention);

  if (ws.customers.length === 0 && ws.tickets.length === 0)
    return (
      <StartCard
        title={t('Welkom bij taskovsky')}
        text={t('Begin met je eerste klant. Daarna komen tickets binnen en maak je taken, documenten en offertes.')}
        action={
          <Link className="tk-btn primary" href="/app/klanten">
            {t('+ Maak je eerste klant')}
          </Link>
        }
      />
    );

  return (
    <>
      <div className="tk-phone-only">
        <MobileHome />
      </div>
      <div className="tk-desk">
      <h1 className="tk-greet">{t('Goedemorgen, {name}', { name: me.name.split(' ')[0] })}</h1>

      <div className="tk-voice">
        <div className="tk-tiles main">
          <button className={view === 'mine' ? 'tk-tile active' : 'tk-tile'} onClick={() => setView('mine')}>
            <span className="tk-tile-n">{open.filter((x) => x.assigneeId === me.id).length}</span>
            <span className="tk-tile-l">{t('Mijn tickets')}</span>
          </button>
          <button className={view === 'open' ? 'tk-tile active' : 'tk-tile'} onClick={() => setView('open')}>
            <span className="tk-tile-n">{unassigned.length}</span>
            <span className="tk-tile-l">{t('Open tickets')}</span>
          </button>
        </div>
        <VoiceTicket />
      </div>

      {isOwner && team.length > 0 && (
        <>
          <h2 className="tk-list-h">{t('Team tickets')}</h2>
          <div className="tk-tiles team">
            {team.map((m) => (
              <button key={m.id} className={view === m.id ? 'tk-tile active' : 'tk-tile'} onClick={() => setView(m.id)}>
                <span className="tk-tile-l">{m.name.split(' ')[0]}</span>
                <span className="tk-tile-n">{open.filter((x) => x.assigneeId === m.id).length}</span>
              </button>
            ))}
          </div>
        </>
      )}

      <h2 className="tk-list-h">{view === 'mine' ? t('Mijn tickets') : view === 'open' ? t('Open tickets') : t('Tickets van {name}', { name: (team.find((m) => m.id === view)?.name ?? '').split(' ')[0] })}</h2>

      <section className="tk-queue">
        {view === 'open' && list.length > 0 && (
          <div className="tk-queue-bar">
            <label>
              <input type="checkbox" checked={chosen.length === list.length} onChange={(e) => setChosen(e.target.checked ? list.map((x) => x.id) : [])} /> {t('Alles selecteren')}
            </label>
            <span className="tk-assign">
              {isOwner && (
                <select value={giveTo} onChange={(e) => setTarget(e.target.value)} aria-label={t('Toewijzen aan')}>
                  {ws.members
                    .filter((m) => m.status === 'actief')
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.id === me.id ? t('Mij') : m.name}
                      </option>
                    ))}
                </select>
              )}
              <button className="tk-btn" disabled={chosen.length === 0} onClick={assign}>
                {isOwner ? t('Toewijzen') : t('Aan mij toewijzen')} {chosen.length > 0 && `(${chosen.length})`}
              </button>
            </span>
          </div>
        )}
        {list.length === 0 ? (
          <p className="tk-block-none">{view === 'open' ? t('Alles is verdeeld') : t('Geen tickets')}</p>
        ) : (
          <ul className="tk-list">
            {list.map((x) => (
              <QueueRow
                key={x.id}
                ticket={x}
                lead={view === 'open' ? <input type="checkbox" aria-label={t('Selecteren')} checked={chosen.includes(x.id)} onChange={() => setChosen((c) => (c.includes(x.id) ? c.filter((i) => i !== x.id) : [...c, x.id]))} /> : undefined}
              />
            ))}
          </ul>
        )}
      </section>

      {(checks.length > 0 || ready.length > 0 || attention.length > 0) && (
        <section className="tk-card tk-alerts">
          {checks.length > 0 && (
            <div>
              <h3>{t('Te controleren')}</h3>
              <ul className="tk-bullets">
                {checks.map((x) => (
                  <li key={x.id}>
                    <Link href={`/app/tickets/${x.id}`}>{x.subject}</Link> · {customerFor(x)?.name ?? '—'}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {ready.length > 0 && (
            <div>
              <h3>{t('Documenten klaar voor controle')}</h3>
              <ul className="tk-bullets">
                {ready.map((x) => (
                  <li key={x.id}>
                    <Link href={`/app/tickets/${x.id}`}>{x.subject}</Link> · {customerFor(x)?.name ?? '—'}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {attention.length > 0 && (
            <div>
              <h3>{t('Aandacht nodig')}</h3>
              <ul className="tk-bullets">
                {attention.map((x) => (
                  <li key={x.id}>
                    <Link href={`/app/tickets/${x.id}`}>{x.subject}</Link> · {x.rating?.score}★
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      </div>
    </>
  );
}
