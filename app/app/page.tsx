'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useWorkspace } from './lib/store';
import { t } from './lib/i18n';
import Board from './components/Board';
import { StartCard } from './components/ui';

/** Dashboard: in één oogopslag wat nieuw is, wat urgent is, jouw werk en met welke klanten we bezig zijn. */
export default function Dashboard() {
  const { ws, me, customerFor } = useWorkspace();
  const [mine, setMine] = useState(false);
  const open = ws.tickets.filter((x) => x.status !== 'afgehandeld');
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
      <h1 className="tk-greet">{t('Goedemorgen, {name}', { name: me.name.split(' ')[0] })}</h1>

      <div className="tk-board-bar">
        <button className={mine ? 'tk-btn' : 'tk-btn primary'} onClick={() => setMine(false)}>
          {t('Alle tickets')}
        </button>
        <button className={mine ? 'tk-btn primary' : 'tk-btn'} onClick={() => setMine(true)}>
          {t('Mijn tickets')}
        </button>
      </div>
      <Board tickets={mine ? open.filter((x) => x.assigneeId === me.id) : open} />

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

    </>
  );
}
