'use client';

import Link from 'next/link';
import { useWorkspace } from './lib/store';
import { Empty, StartCard, StatusPill, formatDate, isOverdue } from './components/ui';
import { t } from './lib/i18n';

export default function Dashboard() {
  const { ws, me, clientName, memberName } = useWorkspace();
  const openTasks = ws.tasks.filter((t) => t.status !== 'klaar');
  const mine = openTasks.filter((t) => t.assigneeId === me.id).sort((a, b) => a.deadline.localeCompare(b.deadline));
  const late = openTasks.filter((t) => isOverdue(t.deadline));
  const openTickets = ws.tickets.filter((t) => t.status !== 'afgehandeld');
  const concepts = ws.tickets.flatMap((t) => t.letters).filter((l) => l.status === 'concept');

  const stats = [
    { label: t('Projecten'), value: ws.clients.length, href: '/app/projecten' },
    { label: t('Open taken'), value: openTasks.length, href: '/app/taken' },
    { label: t('Open tickets'), value: openTickets.length, href: '/app/tickets' },
    { label: t('Te laat'), value: late.length, href: '/app/taken', alert: late.length > 0 },
  ];

  return (
    <>
      {ws.clients.length === 0 && (
        <StartCard
          title={t('Welkom bij taskovsky')}
          text={t('Begin met een project. Daarna voeg je taken toe en komen er tickets van klanten binnen.')}
          action={
            <Link className="tk-btn primary" href="/app/projecten?nieuw=1">
              {t('+ Maak je eerste project')}
            </Link>
          }
        />
      )}

      <div className="tk-stats">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className={s.alert ? 'tk-stat alert' : 'tk-stat'}>
            <span>{s.label}</span>
            <strong>{s.value}</strong>
          </Link>
        ))}
      </div>

      {concepts.length > 0 && (
        <p className="tk-banner">
          ✦ {concepts.length === 1 ? t('Er wacht 1 conceptbrief op goedkeuring.') : t('Er wachten {n} conceptbrieven op goedkeuring.', { n: concepts.length })}
        </p>
      )}

      {(() => {
        const today = new Date().toISOString().slice(0, 10);
        const checks = ws.tickets.filter((x) => x.status === 'wachten' && x.followUpDate && x.followUpDate <= today && (!x.assigneeId || x.assigneeId === me.id));
        const ready = ws.tickets.filter((x) => x.status !== 'afgehandeld' && (x.checklist ?? []).length > 0 && (x.checklist ?? []).every((c) => c.file));
        const attention = ws.tickets.filter((x) => x.attention);
        if (!checks.length && !ready.length && !attention.length) return null;
        return (
          <section className="tk-card tk-alerts">
            {checks.length > 0 && (
              <div>
                <h3>{t('Te controleren')}</h3>
                <ul className="tk-bullets">
                  {checks.map((x) => (
                    <li key={x.id}>
                      <Link href={`/app/tickets/${x.id}`}>{x.subject}</Link> · {formatDate(x.followUpDate ?? '')}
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
                      <Link href={`/app/tickets/${x.id}`}>{x.subject}</Link>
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
        );
      })()}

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

      <div className="tk-grid-2 wide">
        <section className="tk-card">
          <h2>{t('Mijn taken')}</h2>
          {mine.length === 0 && <Empty>{t('Geen open taken. Lekker bezig.')}</Empty>}
          <ul className="tk-list">
            {mine.slice(0, 6).map((t) => (
              <li key={t.id}>
                <div>
                  <strong>{t.title}</strong>
                  <small>{clientName(t.clientId)}</small>
                </div>
                <span className={isOverdue(t.deadline) ? 'tk-late' : 'tk-muted'}>{formatDate(t.deadline)}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="tk-card">
          <h2>{t('Open tickets')}</h2>
          {openTickets.length === 0 && <Empty>{t('Geen open tickets.')}</Empty>}
          <ul className="tk-list">
            {openTickets.slice(0, 6).map((t) => (
              <li key={t.id}>
                <Link href={`/app/tickets/${t.id}`}>
                  <strong>{t.subject}</strong>
                  <small>{clientName(t.clientId)}</small>
                </Link>
                <StatusPill status={t.status} />
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="tk-card">
        <h2>{t('Recente activiteit')}</h2>
        {ws.log.length === 0 && <Empty>{t('Nog geen activiteit.')}</Empty>}
        <ul className="tk-log">
          {ws.log.slice(0, 8).map((l, i) => (
            <li key={i}>
              <strong>{memberName(l.userId)}</strong> {l.text}
              <small>{formatDate(l.at)}</small>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
