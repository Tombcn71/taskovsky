'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useWorkspace } from '../lib/store';
import { ClientForm } from '../components/forms';
import { Empty, Modal, PageHead, StartCard } from '../components/ui';
import { t } from '../lib/i18n';

export default function Projecten() {
  const { ws, space, customerName } = useWorkspace();
  const router = useRouter();
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  // vanaf het dashboard: /app/projecten?nieuw=1 opent meteen het formulier
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has('nieuw')) setAdding(true);
  }, []);

  const list = ws.clients.filter((c) => c.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <PageHead
        title={t('Projecten')}
        space={space?.name}
        action={
          <button className="tk-btn primary" onClick={() => setAdding(true)}>
            {t('+ Project')}
          </button>
        }
      />
      <input className="tk-search" placeholder={t('Zoek project')} value={q} onChange={(e) => setQ(e.target.value)} />

      {ws.clients.length === 0 ? (
        <StartCard
          title={t('Nog geen projecten')}
          text={t('Een project bundelt taken en tickets. Jij bepaalt wat een project is.')}
          action={
            <button className="tk-btn primary" onClick={() => setAdding(true)}>
              {t('+ Maak je eerste project')}
            </button>
          }
        />
      ) : (
        list.length === 0 && <Empty>{t('Geen projecten gevonden.')}</Empty>
      )}
      <div className="tk-cards">
        {list.map((c) => {
          const openTasks = ws.tasks.filter((t) => t.clientId === c.id && t.status !== 'klaar').length;
          const openTickets = ws.tickets.filter((t) => t.clientId === c.id && t.status !== 'afgehandeld').length;
          return (
            <Link key={c.id} href={`/app/projecten/${c.id}`} className="tk-card tk-client">
              <h3>{c.name}</h3>
              <p className="tk-muted">{customerName(c.customerId) || t('Intern project')}</p>
              <div className="tk-client-meta">
                <span>{t('{n} open taken', { n: openTasks })}</span>
                <span>{t('{n} open tickets', { n: openTickets })}</span>
              </div>
            </Link>
          );
        })}
      </div>

      <Modal open={adding} title={t('Nieuw project')} onClose={() => setAdding(false)}>
        <ClientForm
          onDone={(id) => {
            setAdding(false);
            router.push(`/app/projecten/${id}`);
          }}
        />
      </Modal>
    </>
  );
}
