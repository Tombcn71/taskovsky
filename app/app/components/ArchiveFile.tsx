'use client';

import { useState } from 'react';
import { useWorkspace } from '../lib/store';
import { useToast } from './feedback';
import { t } from '../lib/i18n';
import type { Attachment, PostItem, Ticket } from '../lib/types';

const OK = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'image/gif'];

/** Een bijlage van dit ticket (bijv. uit een binnengekomen mail) bewaren in het klantarchief, met uitgelezen gegevens. */
export default function ArchiveFile({ ticket, file }: { ticket: Ticket; file: Attachment }) {
  const { ws, me, customerFor, update, uid } = useWorkspace();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const customer = customerFor(ticket);
  const done = (ws.post ?? []).some((x) => x.ticketId === ticket.id && x.file.name === file.name);
  if (done || !OK.includes(file.mediaType)) return null;

  async function archive() {
    if (!customer) return toast(t('Koppel dit ticket eerst aan een klant.'), 'error');
    setBusy(true);
    try {
      const res = await fetch('/api/ai/post', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mediaType: file.mediaType, data: file.data, name: file.name }) });
      const data = (await res.json()) as { blobPath?: string; post?: Pick<PostItem, 'sender' | 'letterDate' | 'reference' | 'subject' | 'deadline' | 'text' | 'note'>; error?: string };
      if (!res.ok || !data.post) throw new Error(data.error || 'fout');
      const item: PostItem = { id: uid(), spaceId: customer.spaceId, status: 'ticket', file: data.blobPath ? { name: file.name, mediaType: file.mediaType, data: '' } : file, blobPath: data.blobPath, ...data.post, customerId: customer.id, ticketId: ticket.id, note: data.post.note || ticket.subject, createdAt: new Date().toISOString(), createdBy: me.id };
      update((w) => ({ ...w, post: [item, ...(w.post ?? [])], tickets: w.tickets.map((x) => (x.id === ticket.id ? { ...x, postIds: [...(x.postIds ?? []), item.id] } : x)) }), `Bijlage bewaard in klantarchief: ${file.name}`);
      toast(t('Bewaard in het klantarchief'));
    } catch (e) {
      toast(e instanceof Error && e.message !== 'fout' ? e.message : t('De brief kon niet worden gelezen.'), 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <button type="button" className="tk-btn" disabled={busy} onClick={archive}>
      {busy ? t('Bezig met lezen…') : t('Bewaren in klantarchief')}
    </button>
  );
}
