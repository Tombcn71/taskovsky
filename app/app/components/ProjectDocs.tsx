'use client';

import Link from 'next/link';
import { useWorkspace } from '../lib/store';
import { t } from '../lib/i18n';
import { Done, StartCard, formatDate } from './ui';

/** Tabblad Documenten in een project: overzicht + snel een brief of contract maken. */
export default function ProjectDocs({ projectId }: { projectId: string }) {
  const { ws } = useWorkspace();
  const docs = ws.docs.filter((d) => d.clientId === projectId);
  const actions = (
    <div className="tk-actions">
      <Link className="tk-btn primary" href={`/app/documenten/nieuw?soort=brief&project=${projectId}`}>
        {t('+ Nieuwe brief')}
      </Link>
      <Link className="tk-btn" href={`/app/documenten/nieuw?soort=contract&project=${projectId}`}>
        {t('+ Nieuw contract')}
      </Link>
      <Link className="tk-btn" href={`/app/documenten/nieuw?soort=sjabloon&project=${projectId}`}>
        {t('+ Uit sjabloon')}
      </Link>
    </div>
  );

  if (docs.length === 0) return <StartCard title={t('Nog geen documenten in dit project')} text={t('Maak een brief aan de Belastingdienst of een contract.')} action={actions} />;

  return (
    <>
      <div className="tk-docs-head">{actions}</div>
      <section className="tk-card">
        <ul className="tk-list">
          {docs.map((d) => (
            <li key={d.id}>
              <Link href={`/app/documenten/${d.id}`}>
                <strong>{ws.templates.find((x) => x.id === d.templateId)?.name ?? t('Document')}</strong>
                <small>
                  {t(d.kind === 'brief' ? 'Brief' : 'Contract')} · {formatDate(d.createdAt)}
                </small>
              </Link>
              {d.status === 'goedgekeurd' ? <Done>{t('Goedgekeurd')}</Done> : <span className="tk-pill s-bezig">{t('Concept')}</span>}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
