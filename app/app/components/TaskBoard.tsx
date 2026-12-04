'use client';

import { useState, type DragEvent } from 'react';
import { useWorkspace } from '../lib/store';
import type { Task, TaskStatus } from '../lib/types';
import { TaskForm } from './forms';
import TimeTracker from './TimeTracker';
import { Modal, formatDate, isOverdue, taskLabel } from './ui';
import { t as tr } from '../lib/i18n';

const COLUMNS: TaskStatus[] = ['todo', 'bezig', 'klaar'];

export default function TaskBoard({ tasks, showClient = true }: { tasks: Task[]; showClient?: boolean }) {
  const { update, memberName, clientName, customerFor } = useWorkspace();
  const [editing, setEditing] = useState<Task | null>(null);
  const [over, setOver] = useState<TaskStatus | null>(null);

  function move(id: string, status: TaskStatus) {
    update((w) => ({ ...w, tasks: w.tasks.map((t) => (t.id === id ? { ...t, status } : t)) }));
  }

  function onDrop(e: DragEvent, status: TaskStatus) {
    e.preventDefault();
    setOver(null);
    const id = e.dataTransfer.getData('text/plain');
    if (id) move(id, status);
  }

  return (
    <>
      <div className="tk-board">
        {COLUMNS.map((col) => {
          const items = tasks.filter((t) => t.status === col);
          return (
            <section
              key={col}
              className={over === col ? 'tk-col over' : 'tk-col'}
              onDragOver={(e) => {
                e.preventDefault();
                setOver(col);
              }}
              onDragLeave={() => setOver(null)}
              onDrop={(e) => onDrop(e, col)}
            >
              <h3>
                {taskLabel(col)} <span>{items.length}</span>
              </h3>
              {items.map((t) => (
                <article
                  key={t.id}
                  className="tk-task"
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData('text/plain', t.id)}
                  onClick={() => setEditing(t)}
                >
                  <strong>{t.title}</strong>
                  {showClient && (
                    <small>
                      {customerFor(t)?.name ?? tr('Intern')}
                      {t.clientId ? ` · ${clientName(t.clientId)}` : ''}
                    </small>
                  )}
                  <div className="tk-task-meta">
                    <span className={t.status !== 'klaar' && isOverdue(t.deadline) ? 'tk-late' : ''}>{formatDate(t.deadline)}</span>
                    <span className="tk-avatar sm" title={memberName(t.assigneeId)}>
                      {memberName(t.assigneeId).slice(0, 1)}
                    </span>
                  </div>
                  <select
                    className="tk-task-move"
                    value={t.status}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => move(t.id, e.target.value as TaskStatus)}
                    aria-label={tr('Status')}
                  >
                    {COLUMNS.map((c) => (
                      <option key={c} value={c}>
                        {taskLabel(c)}
                      </option>
                    ))}
                  </select>
                </article>
              ))}
            </section>
          );
        })}
      </div>
      <Modal open={Boolean(editing)} title={tr('Taak bewerken')} onClose={() => setEditing(null)}>
        {editing && (
          <>
            <TaskForm initial={editing} onDone={() => setEditing(null)} />
            <TimeTracker taskId={editing.id} />
          </>
        )}
      </Modal>
    </>
  );
}
