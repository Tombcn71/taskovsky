'use client';

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { t } from '../lib/i18n';
import { Modal } from './ui';

/* Meldingen (toasts) en een bevestigingsvenster in de stijl van taskovsky. */

type Kind = 'success' | 'error' | 'info';
interface Toast {
  id: number;
  text: string;
  kind: Kind;
}
interface ConfirmOptions {
  title: string;
  text?: string;
  confirmLabel?: string;
  danger?: boolean;
}

const ToastContext = createContext<(text: string, kind?: Kind) => void>(() => {});
const ConfirmContext = createContext<(o: ConfirmOptions) => Promise<boolean>>(async () => false);

export const useToast = () => useContext(ToastContext);
export const useConfirm = () => useContext(ConfirmContext);

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);
  const [ask, setAsk] = useState<ConfirmOptions | null>(null);
  const answer = useRef<(ok: boolean) => void>(() => {});

  const dismiss = useCallback((id: number) => setToasts((list) => list.filter((x) => x.id !== id)), []);

  const toast = useCallback(
    (text: string, kind: Kind = 'success') => {
      const id = nextId.current++;
      setToasts((list) => [...list.slice(-3), { id, text, kind }]);
      setTimeout(() => dismiss(id), kind === 'error' ? 6000 : 3500);
    },
    [dismiss],
  );

  const confirm = useCallback(
    (o: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        answer.current = resolve;
        setAsk(o);
      }),
    [],
  );

  function close(ok: boolean) {
    answer.current(ok);
    setAsk(null);
  }

  return (
    <ToastContext.Provider value={toast}>
      <ConfirmContext.Provider value={confirm}>
        {children}

        <div className="tk-toasts" aria-live="polite">
          {toasts.map((x) => (
            <div key={x.id} className={`tk-toast ${x.kind}`} role={x.kind === 'error' ? 'alert' : 'status'}>
              <span className="tk-toast-icon" aria-hidden="true">
                {x.kind === 'success' && (
                  <svg width="20" height="20" viewBox="0 0 20 20">
                    <circle cx="10" cy="10" r="10" />
                    <path d="M6 10.5l2.6 2.6L14 7.5" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
                {x.kind === 'error' && '!'}
              </span>
              <span className="tk-toast-text">{x.text}</span>
              <button className="tk-toast-close" onClick={() => dismiss(x.id)} aria-label={t('Sluiten')}>
                ×
              </button>
            </div>
          ))}
        </div>

        <Modal open={Boolean(ask)} title={ask?.title ?? ''} onClose={() => close(false)}>
          {ask && (
            <div className="tk-confirm">
              {ask.text && <p className="tk-muted">{ask.text}</p>}
              <div className="tk-actions">
                <button className={ask.danger ? 'tk-btn danger-solid' : 'tk-btn primary'} onClick={() => close(true)} autoFocus>
                  {ask.confirmLabel ?? t('Verwijderen')}
                </button>
                <button className="tk-btn" onClick={() => close(false)}>
                  {t('Annuleren')}
                </button>
              </div>
            </div>
          )}
        </Modal>
      </ConfirmContext.Provider>
    </ToastContext.Provider>
  );
}

/** Activiteitsteksten (opgeslagen in het Nederlands) vertalen voor de melding. */
export function logToToast(text: string) {
  let m = text.match(/^(.*) uitgenodigd als (.*)$/);
  if (m) return t('{name} uitgenodigd als {role}', { name: m[1], role: t(m[2]) });
  m = text.match(/^(.*) verwijderd uit het team$/);
  if (m) return t('{name} verwijderd uit het team', { name: m[1] });
  m = text.match(/^Ticketstatus → (.*)$/);
  if (m) return `${t('Ticketstatus')} → ${m[1]}`;
  const i = text.indexOf(': ');
  return i > 0 ? `${t(text.slice(0, i))}: ${text.slice(i + 2)}` : t(text);
}
