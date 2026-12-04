'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useWorkspace } from '../lib/store';
import { langLabel } from '../lib/customers';
import { t } from '../lib/i18n';
import CustomerForm from '../components/CustomerForm';
import { Empty, Modal, PageHead, StartCard } from '../components/ui';

export default function Klanten() {
  const { ws, space } = useWorkspace();
  const router = useRouter();
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  const list = ws.customers.filter((c) => `${c.name} ${c.contact} ${c.city} ${c.kvk}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <PageHead
        title={t('Klanten')}
        space={space?.name}
        action={
          <button className="tk-btn primary" onClick={() => setAdding(true)}>
            {t('+ Klant')}
          </button>
        }
      />
      {ws.customers.length === 0 ? (
        <StartCard
          title={t('Nog geen klanten')}
          text={t('Een klantkaart bundelt de gegevens, het werk, de documenten en de overeenkomsten van één klant.')}
          action={
            <button className="tk-btn primary" onClick={() => setAdding(true)}>
              {t('+ Maak je eerste klant')}
            </button>
          }
        />
      ) : (
        <>
          <input className="tk-search" placeholder={t('Zoek op naam, contact, plaats of KvK')} value={q} onChange={(e) => setQ(e.target.value)} />
          {list.length === 0 && <Empty>{t('Geen klanten gevonden.')}</Empty>}
          <div className="tk-cards">
            {list.map((c) => {
              const projects = ws.clients.filter((p) => p.customerId === c.id);
              const pids = new Set(projects.map((p) => p.id));
              const open = ws.tickets.filter((x) => pids.has(x.clientId) && x.status !== 'afgehandeld').length;
              return (
                <Link key={c.id} href={`/app/klanten/${c.id}`} className="tk-card tk-client">
                  <span className="tk-client-kind">{t(c.kind)}</span>
                  <h3>{c.name}</h3>
                  <p className="tk-muted">{[c.contact, c.city].filter(Boolean).join(' · ') || '—'}</p>
                  <div className="tk-client-meta">
                    <span>{t('Taal')}: {t(langLabel(c.language))}</span>
                    <span>{t('{n} projecten', { n: projects.length })}</span>
                    <span>{t('{n} open tickets', { n: open })}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </>
      )}
      <Modal open={adding} title={t('Nieuwe klant')} onClose={() => setAdding(false)}>
        <CustomerForm
          onDone={(id) => {
            setAdding(false);
            router.push(`/app/klanten/${id}`);
          }}
        />
      </Modal>
    </>
  );
}
