'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useWorkspace } from '../lib/store';
import type { TemplateKind } from '../lib/types';
import { t } from '../lib/i18n';
import { Icon, SPARKLES } from '@/app/components/icons';
import TemplatesManager from '../components/TemplatesManager';
import { Done, PageHead, StartCard, formatDate } from '../components/ui';

const LETTER_ICON = 'M4 6a2 2 0 012-2h12a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM4 7l8 6 8-6';
const FIELD_ICON = 'M4 6h16M4 12h10M4 18h7M17 15l2 2 4-4';
const CONTRACT_ICON = 'M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9l-6-6zM14 3v6h6M8 13h8M8 17h4M15 18l1.5 1.5L19 17';

interface Row {
  id: string;
  href: string;
  kind: TemplateKind;
  name: string;
  project: string;
  date: string;
  approved: boolean;
  approver: string;
  viaTicket: boolean;
}

export default function Documenten() {
  const { ws, space, clientName, memberName } = useWorkspace();
  const [tab, setTab] = useState<'documenten' | 'sjablonen'>('documenten');
  const [filter, setFilter] = useState<'' | TemplateKind>('');
  const [q, setQ] = useState('');

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('tab') === 'sjablonen') setTab('sjablonen');
  }, []);

  const tplName = (id: string) => ws.templates.find((x) => x.id === id)?.name ?? t('Document');
  const rows: Row[] = [
    ...ws.docs.map((d) => ({
      id: d.id,
      href: `/app/documenten/${d.id}`,
      kind: d.kind,
      name: tplName(d.templateId),
      project: d.clientId ? clientName(d.clientId) : '',
      date: d.createdAt,
      approved: d.status === 'goedgekeurd',
      approver: memberName(d.approvedBy ?? ''),
      viaTicket: Boolean(d.ticketId),
    })),
    // brieven die vanuit een ticket zijn gemaakt
    ...ws.tickets.flatMap((tk) =>
      tk.letters.map((l) => ({
        id: l.id,
        href: `/app/tickets/${tk.id}`,
        kind: 'brief' as const,
        name: tplName(l.templateId),
        project: clientName(tk.clientId),
        date: l.createdAt,
        approved: l.status === 'goedgekeurd',
        approver: memberName(l.approvedBy ?? ''),
        viaTicket: true,
      })),
    ),
  ]
    .filter((r) => (!filter || r.kind === filter) && `${r.name} ${r.project}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <>
      <PageHead title={t('Documenten')} space={space?.name} sub={t('Brieven aan de Belastingdienst en contracten, opgesteld met AI en goedgekeurd door jou.')} />

      <div className="tk-tabs">
        <button className={tab === 'documenten' ? 'active' : ''} onClick={() => setTab('documenten')}>
          {t('Documenten')}
        </button>
        <button className={tab === 'sjablonen' ? 'active' : ''} onClick={() => setTab('sjablonen')}>
          {t('Sjablonen')}
        </button>
      </div>

      {tab === 'sjablonen' ? (
        <TemplatesManager />
      ) : (
        <>
          <div className="tk-new-docs">
            <Link href="/app/documenten/nieuw?soort=brief" className="tk-new-doc">
              <span className="tk-new-doc-ico">
                <Icon d={LETTER_ICON} size={24} />
              </span>
              <span>
                <strong>{t('Nieuwe brief')}</strong>
                <small>{t('Betalingsregeling, uitstel of bezwaar bij de Belastingdienst')}</small>
              </span>
              <span className="tk-new-doc-ai" aria-hidden="true">
                <Icon d={SPARKLES} size={18} />
              </span>
            </Link>
            <Link href="/app/documenten/nieuw?soort=contract" className="tk-new-doc">
              <span className="tk-new-doc-ico">
                <Icon d={CONTRACT_ICON} size={24} />
              </span>
              <span>
                <strong>{t('Nieuw contract')}</strong>
                <small>{t('Meewerkende partner, rekening-courant of lening')}</small>
              </span>
              <span className="tk-new-doc-ai" aria-hidden="true">
                <Icon d={SPARKLES} size={18} />
              </span>
            </Link>
            <Link href="/app/documenten/nieuw?soort=sjabloon" className="tk-new-doc">
              <span className="tk-new-doc-ico">
                <Icon d={FIELD_ICON} size={24} />
              </span>
              <span>
                <strong>{t('Document uit sjabloon')}</strong>
                <small>{t('Vaste tekst met velden uit de klantkaart, een formulier of een scan')}</small>
              </span>
            </Link>
          </div>

          <div className="tk-filters">
            <div className="tk-switch">
              {(['', 'brief', 'contract', 'sjabloon'] as const).map((k) => (
                <button key={k || 'alle'} className={filter === k ? 'active' : ''} onClick={() => setFilter(k)}>
                  {t(k === '' ? 'Alle' : k === 'brief' ? 'Brieven' : k === 'contract' ? 'Contracten' : 'Uit sjabloon')}
                </button>
              ))}
            </div>
            <input className="tk-search" placeholder={t('Zoek document')} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>

          {rows.length === 0 ? (
            <StartCard title={t('Nog geen documenten')} text={t('Kies hierboven een brief of contract om te beginnen.')} />
          ) : (
            <section className="tk-card">
              <ul className="tk-list">
                {rows.map((r) => (
                  <li key={r.id}>
                    <Link href={r.href}>
                      <strong>{r.name}</strong>
                      <small>
                        {t(r.kind === 'brief' ? 'Brief' : r.kind === 'contract' ? 'Contract' : 'Uit sjabloon')}
                        {r.project && ` · ${r.project}`}
                        {r.viaTicket && ` · ${t('via ticket')}`} · {formatDate(r.date)}
                      </small>
                    </Link>
                    {r.approved ? <Done>{t('Goedgekeurd')}</Done> : <span className="tk-pill s-bezig">{t('Concept')}</span>}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </>
  );
}
