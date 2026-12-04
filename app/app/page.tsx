'use client';

import Link from 'next/link';
import { useWorkspace } from './lib/store';
import { t } from './lib/i18n';
import { byUrgency, isNew, isUrgent } from './lib/urgency';
import TicketRow from './components/TicketRow';
import { Empty, StartCard, formatDate, isOverdue } from './components/ui';

/** Dashboard: in één oogopslag wat nieuw is, wat urgent is, jouw werk en met welke klanten we bezig zijn. */
export default function Dashboard() {
  const { ws, me, customerFor, clientName } = useWorkspace();
  const open = ws.tickets.filter((x) => x.status !== 'afgehandeld');
  const fresh = open.filter(isNew).sort(byUrgency);
  const urgent = open.filter((x) => isUrgent(x) && !isNew(x)).sort(byUrgency);
  const myTickets = open.filter((x) => x.assigneeId === me.id && !isNew(x) && !isUrgent(x)).sort(byUrgency);
  const myTasks = ws.tasks.filter((x) => x.assigneeId === me.id && x.status !== 'klaar').sort((a, b) => (a.deadline || '9999').localeCompare(b.deadline || '9999'));
  const today = new Date().toISOString().slice(0, 10);
  const checks = open.filter((x) => x.status === 'wachten' && x.followUpDate && x.followUpDate <= today);
  const ready = open.filter((x) => (x.checklist ?? []).length > 0 && (x.checklist ?? []).every((c) => c.file));
  const attention = ws.tickets.filter((x) => x.attention);

  // klanten waar we mee bezig zijn: open tickets, laatste activiteit
  const busy = ws.customers
    .map((c) => {
      const list = open.filter((x) => customerFor(x)?.id === c.id);
      const last = list.map((x) => x.createdAt).sort().pop() ?? '';
      return { c, n: list.length, urgent: list.filter(isUrgent).length, last };
    })
    .filter((x) => x.n > 0)
    .sort((a, b) => b.urgent - a.urgent || b.last.localeCompare(a.last))
    .slice(0, 8);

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
      <div className="tk-dash-top">
        <Link href="/app/tickets" className={fresh.length ? 'tk-stat new' : 'tk-stat'}>
          <span>{t('Nieuw binnengekomen')}</span>
          <strong>{fresh.length}</strong>
        </Link>
        <Link href="/app/tickets" className={urgent.length + fresh.filter(isUrgent).length ? 'tk-stat alert' : 'tk-stat'}>
          <span>{t('Urgent')}</span>
          <strong>{open.filter(isUrgent).length}</strong>
        </Link>
        <Link href="/app/tickets" className="tk-stat">
          <span>{t('Open tickets')}</span>
          <strong>{open.length}</strong>
        </Link>
        <Link href="/app/taken" className="tk-stat">
          <span>{t('Mijn taken')}</span>
          <strong>{myTasks.length}</strong>
        </Link>
      </div>

      {fresh.length > 0 && (
        <section className="tk-card tk-dash-block new">
          <h2>
            {t('Nieuw binnengekomen')} <span className="tk-count">{fresh.length}</span>
          </h2>
          <ul className="tk-list">
            {fresh.slice(0, 8).map((x) => (
              <TicketRow key={x.id} ticket={x} />
            ))}
          </ul>
        </section>
      )}

      {urgent.length > 0 && (
        <section className="tk-card tk-dash-block urgent">
          <h2>
            {t('Urgent')} <span className="tk-count">{urgent.length}</span>
          </h2>
          <ul className="tk-list">
            {urgent.slice(0, 8).map((x) => (
              <TicketRow key={x.id} ticket={x} />
            ))}
          </ul>
        </section>
      )}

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

      <div className="tk-grid-2 wide">
        <section className="tk-card">
          <h2>{t('Mijn werk')}</h2>
          {myTickets.length === 0 && myTasks.length === 0 && <Empty>{t('Geen open werk. Lekker bezig.')}</Empty>}
          <ul className="tk-list">
            {myTickets.slice(0, 5).map((x) => (
              <TicketRow key={x.id} ticket={x} />
            ))}
            {myTasks.slice(0, 6).map((x) => (
              <li key={x.id}>
                <div>
                  <span className="tk-trow-customer">{customerFor(x)?.name ?? t('Intern')}</span>
                  <strong>{x.title}</strong>
                  {x.clientId && <small>{clientName(x.clientId)}</small>}
                </div>
                <span className={isOverdue(x.deadline) ? 'tk-late' : 'tk-muted'}>{x.deadline ? formatDate(x.deadline) : '—'}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="tk-card">
          <h2>{t('Klanten waar we mee bezig zijn')}</h2>
          {busy.length === 0 && <Empty>{t('Geen open tickets.')}</Empty>}
          <ul className="tk-list">
            {busy.map(({ c, n, urgent: u, last }) => (
              <li key={c.id}>
                <Link href={`/app/klanten/${c.id}`}>
                  <strong>{c.name}</strong>
                  <small>
                    {t('{n} open tickets', { n })}
                    {last && ` · ${t('laatst')} ${formatDate(last)}`}
                  </small>
                </Link>
                {u > 0 && <span className="tk-tag urgent">{t('{n} urgent', { n: u })}</span>}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="tk-quick">
        <Link className="tk-btn" href="/app/documenten/nieuw?soort=brief">
          {t('+ Nieuwe brief')}
        </Link>
        <Link className="tk-btn" href="/app/documenten/nieuw?soort=contract">
          {t('+ Nieuw contract')}
        </Link>
        <Link className="tk-btn" href="/app/beoordelingen">
          {t('Beoordelingen')}
        </Link>
      </div>
    </>
  );
}
