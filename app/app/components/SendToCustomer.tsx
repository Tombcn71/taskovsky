'use client';

import { useState } from 'react';
import { useWorkspace } from '../lib/store';
import { useToast } from './feedback';
import { CLERK_ON } from '@/lib/clerk-config';
import { t } from '../lib/i18n';
import type { Ticket } from '../lib/types';

/** Een klaarstaand bericht direct naar de klant mailen, vanaf het ticketadres: het antwoord komt bij dit ticket binnen. */
export default function SendToCustomer({ ticket, subject, text, onSent }: { ticket: Ticket; subject: string; text: string; onSent?: () => void }) {
  const { ws, customerFor, update } = useWorkspace();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const customer = customerFor(ticket);
  const to = customer?.email || ticket.fromEmail || '';
  const project = ws.clients.find((c) => c.id === ticket.clientId);
  const spaceId = customer?.spaceId ?? project?.spaceId ?? ws.currentSpaceId;
  const space = ws.spaces.find((s) => s.id === spaceId);

  async function send() {
    setBusy(true);
    try {
      const res = await fetch('/api/tickets/reply', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ spaceId, to, subject, text, replyTo: ticket.messageIds ?? [], fresh: true }) });
      const data = (await res.json()) as { messageId?: string; error?: string };
      if (!res.ok || !data.messageId) throw new Error(data.error || 'fout');
      const sentId = data.messageId;
      const now = new Date().toLocaleString('nl-NL');
      update(
        (w) => ({ ...w, tickets: w.tickets.map((x) => (x.id === ticket.id ? { ...x, message: `${x.message}\n\n— ${space?.name ?? ws.orgName} (${now}):\n${text.trim()}`, messageIds: [...(x.messageIds ?? []), sentId] } : x)) }),
        `Bericht verstuurd: ${ticket.subject}`,
      );
      onSent?.();
      toast(t('Verstuurd naar {email}', { email: to }));
    } catch (e) {
      toast(e instanceof Error && e.message !== 'fout' ? e.message : t('Versturen is niet gelukt.'), 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button type="button" className="tk-btn primary" disabled={!to || !CLERK_ON || busy} onClick={send}>
        {busy ? t('Bezig…') : t('Versturen naar klant')}
      </button>
      <small className="tk-note">{to ? t('Gaat naar {email}. Antwoorden komen bij dit ticket binnen.', { email: to }) : t('Deze klant heeft nog geen e-mailadres. Vul dat eerst in op de klantkaart.')}</small>
    </>
  );
}
