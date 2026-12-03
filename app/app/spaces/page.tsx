'use client';

import Link from 'next/link';
import { useStore, useWorkspace } from '../lib/store';
import { t } from '../lib/i18n';
import { PageHead } from '../components/ui';

export default function Spaces() {
  const { ws: all } = useStore();
  const { ws } = useWorkspace();
  if (!all) return null;

  return (
    <>
      <PageHead title={t('Spaces')} sub={t('Kies een space om de instellingen aan te passen.')} />
      <div className="tk-cards">
        {ws.spaces.map((s) => {
          const ids = new Set(all.clients.filter((c) => c.spaceId === s.id).map((c) => c.id));
          const openTasks = all.tasks.filter((x) => ids.has(x.clientId) && x.status !== 'klaar').length;
          const openTickets = all.tickets.filter((x) => ids.has(x.clientId) && x.status !== 'afgehandeld').length;
          return (
            <Link key={s.id} href={`/app/spaces/${s.id}`} className="tk-card tk-client tk-space-card">
              <span className="tk-space-initial">{s.name.slice(0, 1).toUpperCase()}</span>
              <h3>{s.name}</h3>
              <div className="tk-client-meta">
                <span>{t('{n} projecten', { n: ids.size })}</span>
                <span>{t('{n} open taken', { n: openTasks })}</span>
                <span>{t('{n} open tickets', { n: openTickets })}</span>
              </div>
              <span className="tk-btn tk-space-settings">{t('Instellingen')}</span>
            </Link>
          );
        })}
      </div>
    </>
  );
}
