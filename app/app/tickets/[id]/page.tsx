'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useWorkspace } from '../../lib/store';
import type { Ticket, TicketStatus } from '../../lib/types';
import TicketDocs from '../../components/TicketDocs';
import TimeTracker from '../../components/TimeTracker';
import CloseTicket from '../../components/CloseTicket';
import Checklist from '../../components/Checklist';
import CustomerPicker from '../../components/CustomerPicker';
import { useToast } from '../../components/feedback';
import { Empty, PageHead, formatDate, ticketLabel } from '../../components/ui';
import { closeBlock } from '../../lib/time';
import { TICKET_TYPES, ticketType } from '../../lib/tickets';
import { t } from '../../lib/i18n';

export default function TicketDetail() {
  const { id } = useParams<{ id: string }>();
  const { ws, update, memberName, customerFor } = useWorkspace();
  const toast = useToast();
  const [closing, setClosing] = useState(false);
  const [doneText, setDoneText] = useState('');
  const [reply, setReply] = useState('');
  const ticket = ws.tickets.find((x) => x.id === id);
  // geopend = niet meer nieuw
  useEffect(() => {
    if (ticket && !ticket.seenAt) update((w) => ({ ...w, tickets: w.tickets.map((x) => (x.id === ticket.id ? { ...x, seenAt: new Date().toISOString() } : x)) }));
  }, [ticket, update]);
  if (!ticket) return <Empty>{t('Ticket niet gevonden.')}</Empty>;
  const project = ws.clients.find((c) => c.id === ticket.clientId);
  const customer = customerFor(ticket);
  const parent = ticket.parentId ? ws.tickets.find((x) => x.id === ticket.parentId) : undefined;
  const followUps = ws.tickets.filter((x) => x.parentId === ticket.id);
  const closed = ticket.status === 'afgehandeld';

  const patch = (p: Partial<Ticket>, log?: string) => update((w) => ({ ...w, tickets: w.tickets.map((x) => (x.id === id ? { ...x, ...p } : x)) }), log);

  function startClose() {
    // sluiten kan alleen met geboekte tijd en zonder lopende timer (punt 3)
    const block = closeBlock(ws, id);
    if (block) {
      toast(t(block === 'running' ? 'Stop eerst de timer op dit ticket en sla de tijd op.' : 'Registreer tijd om dit ticket te sluiten.'), 'error');
      document.getElementById('tijd')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    setClosing(true);
  }

  // "Afgerond": goedgekeurde documenten, ontvangen stukken en handmatige punten
  const autoDone = [
    ...ws.docs.filter((d) => d.ticketId === id && d.status === 'goedgekeurd').map((d) => `${t('Goedgekeurd')}: ${ws.templates.find((x) => x.id === d.templateId)?.name ?? t('Document')}`),
    ...(ticket.checklist ?? []).filter((c) => c.file).map((c) => `${t('Ontvangen')}: ${c.label}`),
  ];
  // "Wachten op": open punten van de checklist, of een reactie van de instantie
  const waiting = [
    ...(ticket.checklist ?? []).filter((c) => !c.file).map((c) => c.label),
    ...(ticket.status === 'wachten' ? [t('Reactie van de instantie (controle {date})', { date: ticket.followUpDate ? formatDate(ticket.followUpDate) : '—' })] : []),
  ];

  return (
    <>
      <Link href="/app/tickets" className="tk-back">
        {t('← Tickets')}
      </Link>
      <PageHead
        title={ticket.subject}
        sub={[formatDate(ticket.createdAt), customer?.name, project?.name].filter(Boolean).join(' · ')}
        action={
          <div className="tk-actions">
            {!closed ? (
              <>
                <select className="tk-status-select" value={ticket.status} onChange={(e) => patch({ status: e.target.value as TicketStatus }, `Ticketstatus → ${ticketLabel(e.target.value as TicketStatus)}`)} aria-label={t('Status')}>
                  {(['open', 'bezig', 'wachten'] as TicketStatus[]).map((s) => (
                    <option key={s} value={s}>
                      {ticketLabel(s)}
                    </option>
                  ))}
                </select>
                <button className="tk-btn primary" onClick={startClose}>
                  {t('Sluiten')}
                </button>
              </>
            ) : (
              <>
                <span className="tk-pill s-klaar">{ticketLabel('afgehandeld')}</span>
                <button className="tk-btn" onClick={() => patch({ status: 'bezig', closedAt: undefined }, `Ticket heropend: ${ticket.subject}`)}>
                  {t('Heropenen')}
                </button>
              </>
            )}
          </div>
        }
      />

      {/* overdracht: in één oogopslag wat er is gedaan, waar we op wachten en wat de volgende stap is (punt 2) */}
      <section className="tk-card tk-handover">
        <div className={customer ? 'tk-handover-customer' : 'tk-handover-customer missing'}>
          {!customer && <strong>{t('Dit ticket is nog niet aan een klant gekoppeld.')}</strong>}
          <CustomerPicker
            customerId={ticket.customerId ?? customer?.id}
            clientId={ticket.clientId}
            onChange={(v) => patch({ customerId: v.customerId, clientId: v.clientId }, v.customerId ? `Ticket gekoppeld aan klant` : undefined)}
          />
        </div>
        <div className="tk-handover-meta">
          <label>
            {t('Verantwoordelijke')}
            <select value={ticket.assigneeId ?? ''} onChange={(e) => patch({ assigneeId: e.target.value || undefined }, `Verantwoordelijke: ${memberName(e.target.value)}`)}>
              <option value="">—</option>
              {ws.members
                .filter((m) => m.status === 'actief')
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
            </select>
          </label>
          <label>
            {t('Prioriteit')}
            <select value={ticket.priority ?? 'normaal'} onChange={(e) => patch({ priority: e.target.value as Ticket['priority'] })}>
              <option value="hoog">{t('Hoog')}</option>
              <option value="normaal">{t('Normaal')}</option>
              <option value="laag">{t('Laag')}</option>
            </select>
          </label>
          <label>
            {t('Termijn')}
            <input type="date" value={ticket.dueDate ?? ''} onChange={(e) => patch({ dueDate: e.target.value || undefined })} />
          </label>
          <label>
            {t('Soort ticket')}
            <select value={ticket.type ?? 'overig'} onChange={(e) => patch({ type: e.target.value })}>
              {TICKET_TYPES.map((x) => (
                <option key={x.id} value={x.id}>
                  {t(x.name)}
                </option>
              ))}
            </select>
          </label>
          {parent && (
            <p className="tk-muted">
              {t('Vervolg op')}: <Link href={`/app/tickets/${parent.id}`}>{parent.subject}</Link>
            </p>
          )}
          {followUps.map((f) => (
            <p key={f.id} className="tk-muted">
              {t('Vervolgticket')}: <Link href={`/app/tickets/${f.id}`}>{f.subject}</Link> · {ticketLabel(f.status)}
            </p>
          ))}
        </div>
        <div className="tk-handover-cols">
          <div>
            <h3>{t('Afgerond')}</h3>
            <ul className="tk-bullets">
              {autoDone.map((x) => (
                <li key={x}>{x}</li>
              ))}
              {(ticket.done ?? []).map((x, i) => (
                <li key={`${x}-${i}`}>
                  {x}
                  {!closed && (
                    <button className="tk-link" onClick={() => patch({ done: (ticket.done ?? []).filter((_, j) => j !== i) })} aria-label={t('Verwijderen')}>
                      ×
                    </button>
                  )}
                </li>
              ))}
              {autoDone.length === 0 && (ticket.done ?? []).length === 0 && <li className="tk-muted">—</li>}
            </ul>
            {!closed && (
              <form
                className="tk-inline-add"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!doneText.trim()) return;
                  patch({ done: [...(ticket.done ?? []), doneText.trim()] });
                  setDoneText('');
                }}
              >
                <input value={doneText} onChange={(e) => setDoneText(e.target.value)} placeholder={t('+ Gedaan toevoegen')} />
              </form>
            )}
          </div>
          <div>
            <h3>{t('Wachten op')}</h3>
            <ul className="tk-bullets">
              {waiting.map((x) => (
                <li key={x}>{x}</li>
              ))}
              {waiting.length === 0 && <li className="tk-muted">{t('Niets')}</li>}
            </ul>
          </div>
          <div>
            <h3>{t('Volgende stap')}</h3>
            <textarea
              rows={3}
              defaultValue={ticket.nextStep ?? ''}
              key={ticket.nextStep ?? ''}
              placeholder={t('Bijv. brief laten goedkeuren en versturen')}
              onBlur={(e) => e.target.value !== (ticket.nextStep ?? '') && patch({ nextStep: e.target.value })}
              disabled={closed}
            />
          </div>
        </div>

        {/* vervolgticket: controledatum en reactie (punt 5) */}
        {ticket.status === 'wachten' && (
          <div className="tk-followup">
            <label>
              {t('Controledatum')}
              <input type="date" value={ticket.followUpDate ?? ''} onChange={(e) => patch({ followUpDate: e.target.value }, `Nieuwe controledatum: ${e.target.value}`)} />
            </label>
            <label className="tk-followup-reply">
              {t('Reactie ontvangen')}
              <input value={reply} onChange={(e) => setReply(e.target.value)} placeholder={t('Bijv. regeling toegekend, 12 termijnen')} />
            </label>
            <button
              className="tk-btn primary"
              disabled={!reply.trim()}
              onClick={() => {
                patch({ status: 'bezig', followUpDate: undefined, done: [...(ticket.done ?? []), `${t('Reactie ontvangen')}: ${reply.trim()}`] }, `Reactie ontvangen: ${ticket.subject}`);
                setReply('');
              }}
            >
              {t('Verwerken')}
            </button>
          </div>
        )}
      </section>

      {closed && ticket.closingMessage && (
        <section className="tk-card">
          <header className="tk-pane-head">
            <h2>{t('Afsluitbericht')}</h2>
            <button
              className="tk-btn"
              onClick={() =>
                navigator.clipboard
                  .writeText(
                    `${ticket.closingMessage ?? ''}${ticket.ratingRequested && ticket.ratingToken ? `\n\n${t(ticketType(ticket.type).ratingQuestion)}\n${window.location.origin}/beoordeling/${ticket.ratingToken}` : ''}`,
                  )
                  .then(() => toast(t('Gekopieerd')))
                  .catch(() => toast(t('Kopiëren lukte niet.'), 'error'))
              }
            >
              {t('Kopiëren')}
            </button>
          </header>
          <p className="tk-message">{ticket.closingMessage}</p>
          {ticket.ratingRequested && ticket.ratingToken && (
            <p className="tk-note">
              {t('Beoordelingslink')}: <code>{`${typeof window !== 'undefined' ? window.location.origin : ''}/beoordeling/${ticket.ratingToken}`}</code>
            </p>
          )}
          <p className="tk-note">{t('Versturen per e-mail volgt zodra het domein is gekoppeld. Tot die tijd kun je het bericht kopiëren.')}</p>
        </section>
      )}

      <div className="tk-ticket-info">
        <section className="tk-card">
          <h2>{t('Bericht van de klant')}</h2>
          <p className="tk-message">{ticket.message || '—'}</p>
        </section>
        <section className="tk-card">
          <h2>{t('Klant en project')}</h2>
          {customer ? (
            <Link href={`/app/klanten/${customer.id}`} className="tk-strong-link">
              {customer.name}
            </Link>
          ) : (
            <p className="tk-muted">{t('Geen klant gekoppeld')}</p>
          )}
          {project && (
            <p className="tk-muted">
              {t('Project')}: <Link href={`/app/projecten/${project.id}`}>{project.name}</Link>
            </p>
          )}
        </section>
      </div>
      <Checklist ticket={ticket} />
      <TimeTracker ticketId={ticket.id} />
      <TicketDocs ticket={ticket} />
      <CloseTicket ticket={ticket} open={closing} onClose={() => setClosing(false)} />
    </>
  );
}
