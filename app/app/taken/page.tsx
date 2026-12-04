'use client';

import { useState } from 'react';
import { useWorkspace } from '../lib/store';
import { TaskForm } from '../components/forms';
import TaskBoard from '../components/TaskBoard';
import { Modal, PageHead, StartCard } from '../components/ui';
import Link from 'next/link';
import { t } from '../lib/i18n';

export default function Taken() {
  const { ws, me, space, customerFor } = useWorkspace();
  const [adding, setAdding] = useState(false);
  const [onlyMine, setOnlyMine] = useState(false);
  const [customerId, setCustomerId] = useState('');

  const tasks = ws.tasks.filter((t) => (!onlyMine || t.assigneeId === me.id) && (!customerId || (customerId === 'intern' ? !customerFor(t) : customerFor(t)?.id === customerId)));

  return (
    <>
      <PageHead
        title={t('Taken')}
        space={space?.name}
        sub={t('Sleep kaarten tussen de kolommen om de status te wijzigen.')}
        action={
          <button className="tk-btn primary" onClick={() => setAdding(true)} >
            {t('+ Taak')}
          </button>
        }
      />
      <div className="tk-filters">
        <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} aria-label={t('Klant')}>
          <option value="">{t('Alle klanten')}</option>
          <option value="intern">{t('Intern')}</option>
          {ws.customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <label className="tk-check">
          <input type="checkbox" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} /> {t('Alleen mijn taken')}
        </label>
      </div>
      {ws.tasks.length === 0 ? (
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
        <TaskForm customerId={customerId && customerId !== 'intern' ? customerId : undefined} onDone={() => setAdding(false)} />
      </Modal>
    </>
  );
}
