'use client';

import Link from 'next/link';
import { useWorkspace } from './lib/store';
import { t } from './lib/i18n';
import { byUrgency, isNew, isUrgent } from './lib/urgency';
import TicketRow from './components/TicketRow';
import { StartCard, formatDate, isOverdue } from './components/ui';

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

      <div className="tk-dash-cols">
        <section className="tk-card tk-dash-block new">
          <h2>
            {t('Nieuwe tickets')} <span className="tk-count">{fresh.length}</span>
          </h2>
          <p className="tk-block-help">{t('Mails van klanten die nog niemand heeft geopend.')}</p>
          {fresh.length === 0 ? (
            <p className="tk-block-none">{t('Geen tickets')}</p>
          ) : (
            <ul className="tk-list">
              {fresh.slice(0, 8).map((x) => (
                <TicketRow key={x.id} ticket={x} showStatus={false} />
              ))}
            </ul>
          )}
        </section>

        <section className="tk-card tk-dash-block urgent">
          <h2>
            {t('Dringend')} <span className="tk-count">{urgent.length}</span>
          </h2>
          <p className="tk-block-help">{t('Hoge prioriteit, of een termijn binnen 3 dagen.')}</p>
          {urgent.length === 0 ? (
            <p className="tk-block-none">{t('Geen tickets')}</p>
          ) : (
            <ul className="tk-list">
              {urgent.slice(0, 8).map((x) => (
                <TicketRow key={x.id} ticket={x} showStatus={false} />
              ))}
            </ul>
          )}
        </section>

        <section className="tk-card tk-dash-block">
          <h2>
            {t('Mijn werk')} <span className="tk-count">{myTickets.length + myTasks.length}</span>
          </h2>
          <p className="tk-block-help">{t('Tickets en taken die aan jou zijn toegewezen.')}</p>
          {myTickets.length === 0 && myTasks.length === 0 ? (
            <p className="tk-block-none">{t('Geen tickets of taken')}</p>
          ) : (
            <ul className="tk-list">
              {myTickets.slice(0, 6).map((x) => (
                <TicketRow key={x.id} ticket={x} showStatus={false} />
              ))}
              {myTasks.slice(0, 6).map((x) => (
                <li key={x.id}>
                  <div>
                    <span className="tk-trow-customer">
                      {t('Klant')}: {customerFor(x)?.name ?? t('Intern')}
                    </span>
                    <strong>{x.title}</strong>
                    {x.clientId && <small>{clientName(x.clientId)}</small>}
                  </div>
                  <span className={isOverdue(x.deadline) ? 'tk-late' : 'tk-muted'}>{x.deadline ? formatDate(x.deadline) : '—'}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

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
