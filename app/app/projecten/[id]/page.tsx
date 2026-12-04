'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { useWorkspace } from '../../lib/store';
import { ClientForm, TaskForm, TicketForm } from '../../components/forms';
import TaskBoard from '../../components/TaskBoard';
import ProjectDocs from '../../components/ProjectDocs';
import { Empty, Modal, PageHead, StartCard, StatusPill, formatDate } from '../../components/ui';
import { t } from '../../lib/i18n';
import { useConfirm } from '../../components/feedback';

type Tab = 'taken' | 'tickets' | 'documenten';

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { ws, space, update, customerOf } = useWorkspace();
  const confirm = useConfirm();
  const [tab, setTab] = useState<Tab>('taken');
  const [modal, setModal] = useState<'' | 'taak' | 'ticket' | 'bewerken'>('');

  const client = ws.clients.find((c) => c.id === id);
  if (!client) return <Empty>{t('Project niet gevonden.')}</Empty>;

  const tasks = ws.tasks.filter((t) => t.clientId === id);
  const tickets = ws.tickets.filter((t) => t.clientId === id);

  async function remove() {
    if (!client) return;
    if (!(await confirm({ title: t('Project verwijderen'), text: t('{name} en alle taken en tickets verwijderen?', { name: client.name }), danger: true }))) return;
    update(
      (w) => ({
        ...w,
        clients: w.clients.filter((c) => c.id !== id),
        tasks: w.tasks.filter((t) => t.clientId !== id),
        tickets: w.tickets.filter((t) => t.clientId !== id),
        docs: (w.docs ?? []).filter((d) => d.clientId !== id),
      }),
      `Project verwijderd: ${client.name}`,
    );
    router.push('/app/projecten');
  }

  return (
    <>
      <Link href="/app/projecten" className="tk-back">
        {t('← Projecten')}
      </Link>
      <PageHead
        title={client.name}
        sub={customerOf(client.id)?.name ? `${t('Klant')}: ${customerOf(client.id)?.name}` : t('Intern project')}
        action={
          <div className="tk-actions">
            <button className="tk-btn" onClick={() => setModal('bewerken')}>
              {t('Bewerken')}
            </button>
            <button className="tk-btn danger" onClick={remove}>
              {t('Verwijderen')}
            </button>
            <button className="tk-btn" onClick={() => setModal('ticket')}>
              {t('+ Ticket')}
            </button>
            <button className="tk-btn primary" onClick={() => setModal('taak')}>
              {t('+ Taak')}
            </button>
          </div>
        }
      />

      <div className="tk-tabs">
        {(['taken', 'tickets', 'documenten'] as Tab[]).map((x) => (
          <button key={x} className={tab === x ? 'active' : ''} onClick={() => setTab(x)}>
            {x === 'taken' ? t('Taken ({n})', { n: tasks.length }) : x === 'tickets' ? t('Tickets ({n})', { n: tickets.length }) : t('Documenten ({n})', { n: (ws.docs ?? []).filter((d) => d.clientId === id).length })}
          </button>
        ))}
      </div>

      {tab === 'taken' &&
        (tasks.length === 0 ? (
          <StartCard
            title={t('Nog geen taken in dit project')}
            text={t('Taken zijn intern werk, met een deadline en iemand die het doet.')}
            action={
              <button className="tk-btn primary" onClick={() => setModal('taak')}>
                {t('+ Maak een taak')}
              </button>
            }
          />
        ) : (
          <TaskBoard tasks={tasks} showClient={false} />
        ))}

      {tab === 'tickets' && (
        <section className="tk-card">
          {tickets.length === 0 && (
            <StartCard
              title={t('Nog geen tickets voor dit project')}
              text={t('Tickets zijn vragen en documenten van klanten.')}
              action={
                <button className="tk-btn primary" onClick={() => setModal('ticket')}>
                  {t('+ Maak een ticket')}
                </button>
              }
            />
          )}
          <ul className="tk-list">
            {tickets.map((tk) => (
              <li key={tk.id}>
                <Link href={`/app/tickets/${tk.id}`}>
                  <strong>{tk.subject}</strong>
                  <small>{formatDate(tk.createdAt)}</small>
                </Link>
                <StatusPill status={tk.status} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {tab === 'documenten' && <ProjectDocs projectId={client.id} />}

      <Modal open={modal === 'taak'} title={t('Nieuwe taak')} onClose={() => setModal('')}>
        <TaskForm clientId={client.id} onDone={() => setModal('')} />
      </Modal>
      <Modal open={modal === 'ticket'} title={t('Nieuw ticket')} onClose={() => setModal('')}>
        <TicketForm clientId={client.id} onDone={(tid) => router.push(`/app/tickets/${tid}`)} />
      </Modal>
      <Modal open={modal === 'bewerken'} title={t('Project bewerken')} onClose={() => setModal('')}>
        <ClientForm initial={client} onDone={() => setModal('')} />
      </Modal>
    </>
  );
}
