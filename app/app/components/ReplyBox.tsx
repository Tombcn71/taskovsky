'use client';

import { useState } from 'react';
import { useSpeech } from './useSpeech';
import { useWorkspace } from '../lib/store';
import { useToast } from './feedback';
import { CLERK_ON } from '@/lib/clerk-config';
import { t } from '../lib/i18n';
import type { Ticket } from '../lib/types';

/** Antwoord op een ticket: kort inspreken of typen, de AI maakt er een formele mail van, jij verstuurt. */
export default function ReplyBox({ ticket }: { ticket: Ticket }) {
  const { ws, me, customerFor, update } = useWorkspace();
  const toast = useToast();
  const [notes, setNotes] = useState('');
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState<'' | 'draft' | 'send'>('');
  const { listening, canSpeak, toggle: toggleMic, stop, interim } = useSpeech(
    (text) => setNotes((n) => `${n}${n && !n.endsWith(' ') ? ' ' : ''}${text}`),
    (message) => toast(message, 'error'),
  );

  const customer = customerFor(ticket);
  const to = customer?.email || ticket.fromEmail || '';
  const project = ws.clients.find((c) => c.id === ticket.clientId);
  const spaceId = customer?.spaceId ?? project?.spaceId ?? ws.currentSpaceId;
  const space = ws.spaces.find((s) => s.id === spaceId);

  async function makeDraft() {
    stop();
    setBusy('draft');
    try {
      const res = await fetch('/api/ai/reply', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ message: ticket.message, notes, customerName: customer?.name ?? '', language: customer?.language, senderName: me.name, officeName: space?.name ?? ws.orgName }),
      });
      const data = (await res.json()) as { content?: string; error?: string };
      if (!res.ok || !data.content) throw new Error(data.error || 'fout');
      setDraft(data.content);
    } catch (e) {
      toast(e instanceof Error && e.message !== 'fout' ? e.message : t('Het antwoord kon niet worden opgesteld.'), 'error');
    } finally {
      setBusy('');
    }
  }

  async function send() {
    setBusy('send');
    try {
      const res = await fetch('/api/tickets/reply', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ spaceId, to, subject: ticket.subject, text: draft, replyTo: ticket.messageIds ?? [] }),
      });
      const data = (await res.json()) as { messageId?: string; error?: string };
      if (!res.ok || !data.messageId) throw new Error(data.error || 'fout');
      const sentId = data.messageId;
      const now = new Date().toLocaleString('nl-NL');
      update(
        (w) => ({
          ...w,
          tickets: w.tickets.map((x) =>
            x.id === ticket.id ? { ...x, message: `${x.message}\n\n— ${space?.name ?? ws.orgName} (${now}):\n${draft.trim()}`, messageIds: [...(x.messageIds ?? []), sentId], status: x.status === 'open' ? 'bezig' : x.status } : x,
          ),
        }),
        `Antwoord verstuurd: ${ticket.subject}`,
      );
      toast(t('Antwoord verstuurd naar {email}', { email: to }));
      setNotes('');
      setDraft('');
    } catch (e) {
      toast(e instanceof Error && e.message !== 'fout' ? e.message : t('Versturen is niet gelukt.'), 'error');
    } finally {
      setBusy('');
    }
  }

  return (
    <section className="tk-card tk-reply">
      <h2>{t('Antwoorden')}</h2>
      {!draft ? (
        <>
          <p className="tk-muted">{t('Zeg of typ kort wat je wilt antwoorden. De AI maakt er een nette mail van.')}</p>
          <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t('Bijv. stuur de papieren voor vrijdag op')} />
          {listening && <p className="tk-note">{interim || t('Ik luister…')}</p>}
          <div className="tk-actions">
            <button type="button" className={listening ? 'tk-btn outline tk-mic on' : 'tk-btn outline tk-mic'} onClick={canSpeak ? toggleMic : () => toast(t('Inspreken werkt in Chrome en Safari. Open de app in een van die browsers.'), 'error')} aria-label={listening ? t('Stop met luisteren') : t('Inspreken')} title={listening ? t('Stop met luisteren') : t('Inspreken')}>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="9" y="3" width="6" height="11" rx="3" />
                <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
              </svg>
              <span>{listening ? t('Stop met luisteren') : t('Inspreken')}</span>
            </button>
            <button className="tk-btn primary tk-mic" disabled={!notes.trim() || busy !== ''} onClick={makeDraft}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
                <path d="M10 3l1.8 5.2L17 10l-5.2 1.8L10 17l-1.8-5.2L3 10l5.2-1.8z" />
                <path d="M18 14l.9 2.6L21.5 17.5l-2.6.9L18 21l-.9-2.6-2.6-.9 2.6-.9z" />
              </svg>
              <span>{busy === 'draft' ? t('Bezig…') : t('Maak er een nette mail van')}</span>
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="tk-muted">{to ? t('Aan: {email}. Lees en pas aan voor je verstuurt.', { email: to }) : t('Deze klant heeft nog geen e-mailadres. Vul dat eerst in op de klantkaart.')}</p>
          <textarea rows={12} value={draft} onChange={(e) => setDraft(e.target.value)} />
          <div className="tk-actions">
            <button className="tk-btn" disabled={busy !== ''} onClick={() => setDraft('')}>
              {t('Terug')}
            </button>
            <button className="tk-btn primary" disabled={!to || !draft.trim() || busy !== '' || !CLERK_ON} onClick={send}>
              {busy === 'send' ? t('Bezig…') : t('Versturen')}
            </button>
          </div>
          {!CLERK_ON && <p className="tk-note">{t('Prototype: versturen werkt alleen als je bent ingelogd.')}</p>}
        </>
      )}
    </section>
  );
}
