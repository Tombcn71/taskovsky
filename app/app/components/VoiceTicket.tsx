'use client';

import { useState } from 'react';
import { useWorkspace } from '../lib/store';
import { useToast } from './feedback';
import { useSpeech } from './useSpeech';
import { t } from '../lib/i18n';
import type { Ticket } from '../lib/types';

interface Proposal {
  customerId: string;
  subject: string;
  message: string;
  dueDate: string;
  assigneeId: string;
  priority: NonNullable<Ticket['priority']>;
}

/** Nieuw ticket inspreken: de AI maakt een voorstel, de medewerker controleert en slaat op. */
export default function VoiceTicket() {
  const { ws, me, isOwner, update, uid } = useWorkspace();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [p, setP] = useState<Proposal | null>(null);
  const { listening, canSpeak, toggle, stop, interim } = useSpeech(
    (s) => setText((n) => `${n}${n && !n.endsWith(' ') ? ' ' : ''}${s}`),
    (message) => toast(message, 'error'),
  );
  const customers = ws.customers.filter((c) => c.spaceId === ws.currentSpaceId);
  const team = ws.members.filter((m) => m.status === 'actief');

  const close = () => {
    stop();
    setOpen(false);
    setText('');
    setP(null);
  };

  async function make() {
    stop();
    setBusy(true);
    try {
      const res = await fetch('/api/ai/ticket', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ transcript: text, customers: customers.map((c) => ({ id: c.id, name: c.name })), members: team.map((m) => ({ id: m.id, name: m.name })) }),
      });
      const data = (await res.json()) as { ticket?: Proposal; error?: string };
      if (!res.ok || !data.ticket) throw new Error(data.error || 'fout');
      setP({ ...data.ticket, assigneeId: isOwner ? data.ticket.assigneeId : me.id });
    } catch (e) {
      toast(e instanceof Error && e.message !== 'fout' ? e.message : t('Het ticket kon niet worden opgesteld.'), 'error');
    } finally {
      setBusy(false);
    }
  }

  function save() {
    if (!p || !p.subject.trim()) return;
    const now = new Date().toISOString();
    const ticket: Ticket = {
      id: uid(),
      clientId: '',
      customerId: p.customerId || undefined,
      subject: p.subject.trim(),
      message: p.message.trim(),
      status: 'open',
      priority: p.priority,
      dueDate: p.dueDate || undefined,
      assigneeId: p.assigneeId || undefined,
      seenAt: p.assigneeId === me.id ? now : undefined,
      createdAt: now,
      letters: [],
    };
    update((w) => ({ ...w, tickets: [ticket, ...w.tickets] }), `Ticket aangemaakt: ${ticket.subject}`);
    toast(t('Ticket aangemaakt'));
    close();
  }

  if (!open)
    return (
      <button className="tk-btn outline tk-mic" onClick={() => setOpen(true)}>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="9" y="3" width="6" height="11" rx="3" />
          <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
        </svg>
        <span>{t('Nieuw ticket inspreken')}</span>
      </button>
    );

  return (
    <section className="tk-card tk-reply">
      <h2>{t('Nieuw ticket')}</h2>
      {!p ? (
        <>
          <p className="tk-muted">{t('Zeg bijvoorbeeld: nieuw ticket voor Jansen, aangifte 2024, deadline vrijdag, geef aan Balthasar.')}</p>
          <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} />
          {listening && <p className="tk-note">{interim || t('Ik luister…')}</p>}
          <div className="tk-actions">
            <button type="button" className={listening ? 'tk-btn outline tk-mic on' : 'tk-btn outline tk-mic'} onClick={canSpeak ? toggle : () => toast(t('Inspreken werkt in Chrome en Safari. Open de app in een van die browsers.'), 'error')} aria-label={listening ? t('Stop met luisteren') : t('Inspreken')} title={listening ? t('Stop met luisteren') : t('Inspreken')}>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="9" y="3" width="6" height="11" rx="3" />
                <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
              </svg>
              <span>{listening ? t('Stop met luisteren') : t('Inspreken')}</span>
            </button>
            <button className="tk-btn primary tk-mic" disabled={!text.trim() || busy} onClick={make}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
                <path d="M10 3l1.8 5.2L17 10l-5.2 1.8L10 17l-1.8-5.2L3 10l5.2-1.8z" />
                <path d="M18 14l.9 2.6L21.5 17.5l-2.6.9L18 21l-.9-2.6-2.6-.9 2.6-.9z" />
              </svg>
              <span>{busy ? t('Bezig…') : t('Maak ticket')}</span>
            </button>
            <button className="tk-btn" onClick={close}>
              {t('Annuleren')}
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="tk-muted">{t('Controleer het voorstel en sla op.')}</p>
          <div className="tk-form">
            <label>
              {t('Klant')}
              <select value={p.customerId} onChange={(e) => setP({ ...p, customerId: e.target.value })}>
                <option value="">—</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t('Onderwerp')}
              <input value={p.subject} onChange={(e) => setP({ ...p, subject: e.target.value })} />
            </label>
            <label>
              {t('Termijn')}
              <input type="date" value={p.dueDate} onChange={(e) => setP({ ...p, dueDate: e.target.value })} />
            </label>
            {isOwner && (
              <label>
                {t('Verantwoordelijke')}
                <select value={p.assigneeId} onChange={(e) => setP({ ...p, assigneeId: e.target.value })}>
                  <option value="">—</option>
                  {team.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>
              {t('Opdracht')}
              <textarea rows={3} value={p.message} onChange={(e) => setP({ ...p, message: e.target.value })} />
            </label>
          </div>
          <div className="tk-actions">
            <button className="tk-btn" onClick={() => setP(null)}>
              {t('Terug')}
            </button>
            <button className="tk-btn primary" disabled={!p.subject.trim()} onClick={save}>
              {t('Opslaan')}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
