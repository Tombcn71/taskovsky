'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useWorkspace } from '../lib/store';
import type { Ticket } from '../lib/types';
import { t } from '../lib/i18n';
import { Icon, SPARKLES } from '@/app/components/icons';
import { Done, formatDate } from './ui';

/** In een ticket: documenten maken (brief of contract) en zien wat er voor de klant is gemaakt. */
export default function TicketDocs({ ticket }: { ticket: Ticket }) {
  const { ws, memberName } = useWorkspace();
  const docs = ws.docs.filter((d) => d.ticketId === ticket.id);
  const tplName = (id: string) => ws.templates.find((x) => x.id === id)?.name ?? t('Document');

  // bijlage van de klant openen in een nieuw tabblad
  const [url, setUrl] = useState('');
  useEffect(() => {
    const a = ticket.attachment;
    if (!a?.data) return setUrl('');
    const bytes = Uint8Array.from(atob(a.data), (c) => c.charCodeAt(0));
    const u = URL.createObjectURL(new Blob([bytes], { type: a.mediaType }));
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [ticket.attachment]);

  return (
    <section className="tk-card tk-ticket-docs">
      <header className="tk-ai-head">
        <span className="tk-ai-badge" aria-hidden="true">
          <Icon d={SPARKLES} size={22} />
        </span>
        <div>
          <h2>{t('Document maken')}</h2>
          <p className="tk-muted">{t('Maak een brief of contract voor deze klant. Het project en de bijlage worden automatisch ingevuld.')}</p>
        </div>
      </header>

      {ticket.attachment && (
        <p className="tk-file">
          <span>📄 {ticket.attachment.name}</span>
          {url && (
            <a className="tk-btn" href={url} target="_blank" rel="noreferrer">
              {t('Bekijken')}
            </a>
          )}
        </p>
      )}

      <div className="tk-actions">
        <Link className="tk-btn outline" href={`/app/documenten/nieuw?soort=brief&ticket=${ticket.id}`}>
          {t('+ Brief')}
        </Link>
        <Link className="tk-btn outline" href={`/app/documenten/nieuw?soort=contract&ticket=${ticket.id}`}>
          {t('+ Contract')}
        </Link>
        <Link className="tk-btn outline" href={`/app/documenten/nieuw?soort=sjabloon&ticket=${ticket.id}`}>
          {t('+ Uit sjabloon')}
        </Link>
      </div>

      {(docs.length > 0 || ticket.letters.length > 0) && (
        <>
          <h3 className="tk-ticket-docs-title">{t('Documenten bij dit ticket')}</h3>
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
            {/* brieven uit de vorige versie van de briefassistent */}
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
        </>
      )}
    </section>
  );
}
