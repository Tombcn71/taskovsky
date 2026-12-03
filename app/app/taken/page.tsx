'use client';

import { useState } from 'react';
import { useWorkspace } from '../lib/store';
import { TaskForm } from '../components/forms';
import TaskBoard from '../components/TaskBoard';
import { Modal, PageHead, StartCard } from '../components/ui';
import Link from 'next/link';
import { t } from '../lib/i18n';

export default function Taken() {
  const { ws, me, space } = useWorkspace();
  const [adding, setAdding] = useState(false);
  const [onlyMine, setOnlyMine] = useState(false);
  const [clientId, setClientId] = useState('');

  const tasks = ws.tasks.filter((t) => (!onlyMine || t.assigneeId === me.id) && (!clientId || t.clientId === clientId));

  return (
    <>
      <PageHead
        title={t('Taken')}
        space={space?.name}
        sub={t('Sleep kaarten tussen de kolommen om de status te wijzigen.')}
        action={
          <button className="tk-btn primary" onClick={() => setAdding(true)} disabled={ws.clients.length === 0}>
            {t('+ Taak')}
          </button>
        }
      />
      <div className="tk-filters">
        <select value={clientId} onChange={(e) => setClientId(e.target.value)} aria-label={t('Project')}>
          <option value="">{t('Alle projecten')}</option>
          {ws.clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <label className="tk-check">
          <input type="checkbox" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} /> {t('Alleen mijn taken')}
        </label>
      </div>
      {ws.clients.length === 0 ? (
        <StartCard
          title={t('Maak eerst een project')}
          text={t('Elke taak hoort bij een project.')}
          action={
            <Link className="tk-btn primary" href="/app/projecten?nieuw=1">
              {t('+ Maak je eerste project')}
            </Link>
          }
        />
      ) : ws.tasks.length === 0 ? (
        <StartCard
          title={t('Nog geen taken')}
          text={t('Taken zijn intern werk, met een deadline en iemand die het doet.')}
          action={
            <button className="tk-btn primary" onClick={() => setAdding(true)}>
              {t('+ Maak een taak')}
            </button>
          }
        />
      ) : (
        <TaskBoard tasks={tasks} />
      )}
      <Modal open={adding} title={t('Nieuwe taak')} onClose={() => setAdding(false)}>
        <TaskForm clientId={clientId || undefined} onDone={() => setAdding(false)} />
      </Modal>
    </>
  );
}
