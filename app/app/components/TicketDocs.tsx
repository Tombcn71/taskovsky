'use client';

import Link from 'next/link';
import { useWorkspace } from '../lib/store';
import type { Ticket } from '../lib/types';
import { t } from '../lib/i18n';
import { Done, formatDate } from './ui';

/** Menu "Document maken": brief, contract of document uit een sjabloon. */
export function DocMenu({ ticketId }: { ticketId: string }) {
  return (
    <details className="tk-menu">
      <summary className="tk-btn outline">{t('Document maken')} ▾</summary>
      <div className="tk-menu-list">
        <Link href={`/app/documenten/nieuw?soort=brief&ticket=${ticketId}`}>{t('Brief')}</Link>
        <Link href={`/app/documenten/nieuw?soort=contract&ticket=${ticketId}`}>{t('Contract')}</Link>
        <Link href={`/app/documenten/nieuw?soort=sjabloon&ticket=${ticketId}`}>{t('Uit sjabloon')}</Link>
      </div>
    </details>
  );
}

/** Documenten bij dit ticket; verschijnt alleen als er iets is. */
export default function TicketDocs({ ticket }: { ticket: Ticket }) {
  const { ws, memberName } = useWorkspace();
  const docs = ws.docs.filter((d) => d.ticketId === ticket.id);
  const tplName = (id: string) => ws.templates.find((x) => x.id === id)?.name ?? t('Document');
  if (docs.length === 0 && ticket.letters.length === 0) return null;
  return (
    <section className="tk-card">
      <h2>{t('Documenten bij dit ticket')}</h2>
      <ul className="tk-list">
        {docs.map((d) => (
          <li key={d.id}>
            <Link href={`/app/documenten/${d.id}`}>
              <strong>{tplName(d.templateId)}</strong>
              <small>
                {t(d.kind === 'brief' ? 'Brief' : d.kind === 'contract' ? 'Contract' : 'Uit sjabloon')} · {formatDate(d.createdAt)} · {memberName(d.createdBy)}
              </small>
            </Link>
            {d.status === 'goedgekeurd' ? <Done>{t('Goedgekeurd')}</Done> : <span className="tk-pill s-bezig">{t('Concept')}</span>}
          </li>
        ))}
        {ticket.letters.map((l) => (
          <li key={l.id}>
            <details className="tk-old-letter">
              <summary>
                <strong>{tplName(l.templateId)}</strong>
                <small>
                  {t('Brief')} · {formatDate(l.createdAt)}
                </small>
              </summary>
              <pre>{l.content}</pre>
            </details>
            {l.status === 'goedgekeurd' ? <Done>{t('Goedgekeurd')}</Done> : <span className="tk-pill s-bezig">{t('Concept')}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
