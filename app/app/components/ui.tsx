'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import type { TaskStatus, TicketStatus } from '../lib/types';
import { dateLocale, t } from '../lib/i18n';

export function Modal({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="tk-modal" onClose={onClose}>
      <div className="tk-modal-head">
        <h2>{title}</h2>
        <button className="tk-icon-btn" onClick={onClose} aria-label={t('Sluiten')}>
          ×
        </button>
      </div>
      {open && children}
    </dialog>
  );
}

export function PageHead({ title, sub, action, space }: { title: string; sub?: string; action?: ReactNode; space?: string }) {
  return (
    <header className="tk-page-head">
      <div>
        <h1>
          {title}
          {space && <small className="tk-title-space">· {space}</small>}
        </h1>
        {sub && <p className="tk-muted">{sub}</p>}
      </div>
      {action}
    </header>
  );
}

const TASK_LABEL: Record<TaskStatus, string> = { todo: 'Te doen', bezig: 'Bezig', klaar: 'Klaar' };
const TICKET_LABEL: Record<TicketStatus, string> = { open: 'Open', bezig: 'In behandeling', wachten: 'Wachten op antwoord', afgehandeld: 'Afgehandeld' };

export const taskLabel = (s: TaskStatus) => t(TASK_LABEL[s]);
export const ticketLabel = (s: TicketStatus) => t(TICKET_LABEL[s]);

export function StatusPill({ status }: { status: TaskStatus | TicketStatus }) {
  const label = t(status in TASK_LABEL ? TASK_LABEL[status as TaskStatus] : TICKET_LABEL[status as TicketStatus]);
  return <span className={`tk-pill s-${status}`}>{label}</span>;
}

export function formatDate(iso: string) {
  if (!iso) return '—';
  const d = new Date(iso);
  return isNaN(d.getTime()) ? iso : d.toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric' });
}

export function isOverdue(iso: string) {
  return Boolean(iso) && new Date(iso) < new Date(new Date().toDateString());
}

/** Leeg scherm met uitleg en een knop om te beginnen. */
export function StartCard({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="tk-start">
      <span className="tk-start-dots" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="tk-empty">{children}</p>;
}

/** Laadanimatie volgens het brandbook: drie cirkels met oplopende intensiteit. */
export function Dots() {
  return (
    <span className="tk-dots" aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}

/** Voltooiing: paarse cirkel met wit vinkje, altijd met tekstlabel. */
export function Done({ children }: { children: ReactNode }) {
  return (
    <span className="tk-done">
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
        <circle cx="10" cy="10" r="10" />
        <path d="M6 10.5l2.6 2.6L14 7.5" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {children}
    </span>
  );
}
