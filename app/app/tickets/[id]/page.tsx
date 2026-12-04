'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useWorkspace } from '../../lib/store';
import type { TicketStatus } from '../../lib/types';
import TicketDocs from '../../components/TicketDocs';
import TimeTracker from '../../components/TimeTracker';
import { useToast } from '../../components/feedback';
import { closeBlock } from '../../lib/time';
import { Empty, PageHead, formatDate, ticketLabel } from '../../components/ui';
import { t } from '../../lib/i18n';

export default function TicketDetail() {
  const { id } = useParams<{ id: string }>();
  const { ws, space, update } = useWorkspace();
  const toast = useToast();
  const ticket = ws.tickets.find((t) => t.id === id);
  if (!ticket) return <Empty>{t('Ticket niet gevonden.')}</Empty>;
  const client = ws.clients.find((c) => c.id === ticket.clientId);

  function setStatus(status: TicketStatus) {
    // sluiten kan alleen met geboekte tijd en zonder lopende timer (punt 3)
    if (status === 'afgehandeld') {
      const block = closeBlock(ws, id);
      if (block) {
        toast(t(block === 'running' ? 'Stop eerst de timer op dit ticket en sla de tijd op.' : 'Registreer tijd om dit ticket te sluiten.'), 'error');
        document.getElementById('tijd')?.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    update(
      (w) => ({ ...w, tickets: w.tickets.map((t) => (t.id === id ? { ...t, status } : t)) }),
      `Ticketstatus → ${ticketLabel(status)}`,
    );
  }

  return (
    <>
      <Link href="/app/tickets" className="tk-back">
        {t('← Tickets')}
      </Link>
      <PageHead
        title={ticket.subject}
        sub={`${formatDate(ticket.createdAt)}`}
        action={
          <select className="tk-status-select" value={ticket.status} onChange={(e) => setStatus(e.target.value as TicketStatus)} aria-label={t('Status')}>
            {(['open', 'bezig', 'afgehandeld'] as TicketStatus[]).map((s) => (
              <option key={s} value={s}>
                {ticketLabel(s)}
              </option>
            ))}
          </select>
        }
      />

      <div className="tk-ticket-info">
          <section className="tk-card">
            <h2>{t('Bericht van de klant')}</h2>
            <p className="tk-message">{ticket.message || '—'}</p>
          </section>
          {client && space && (
            <section className="tk-card">
              <h2>{t('Project')}</h2>
              <Link href={`/app/projecten/${client.id}`} className="tk-strong-link">
                {client.name}
              </Link>
              <p className="tk-muted">
                {space.name}
                <br />
                {space.address}
                <br />
                {space.postcode} {space.city}
                <br />
                KvK {space.kvk || '—'}
              </p>
            </section>
          )}
      </div>
      <TimeTracker ticketId={ticket.id} />
      <TicketDocs ticket={ticket} />
    </>
  );
}
