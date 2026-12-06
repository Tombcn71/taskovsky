'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useWorkspace } from '../lib/store';
import { useToast } from '../components/feedback';
import { Empty, PageHead, formatDate } from '../components/ui';
import { readFile } from '../components/forms';
import { shrinkImage } from '../lib/image';
import DropZone from '../components/DropZone';
import type { Attachment, PostItem } from '../lib/types';
import { uploadPresigned } from '@vercel/blob/client';
const MAX_FILE = 20 * 1024 * 1024;
import { t } from '../lib/i18n';

const OK = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'image/gif'];

/** Secretariaat: de vaste ingang voor binnengekomen brieven, en het archief ervan. */
export default function Secretariaat() {
  const { ws, space, me, update, uid } = useWorkspace();
  const toast = useToast();
  const [tab, setTab] = useState<'inbox' | 'archief'>('inbox');
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(0);

  const all = (ws.post ?? []).filter((x) => x.spaceId === space?.id);
  const inbox = all.filter((x) => x.status === 'nieuw');
  const archive = all.filter((x) => x.status !== 'nieuw');
  const customerName = (id?: string) => ws.customers.find((c) => c.id === id)?.name ?? '';

  async function add(files: File[] | FileList | null) {
    if (!files || !space) return;
    for (const f of Array.from(files)) {
      if (!OK.includes(f.type)) {
        toast(t('{name}: upload een pdf of afbeelding.', { name: f.name }), 'error');
        continue;
      }
      if (f.size > MAX_FILE) {
        toast(t('{name}: bestand is groter dan 20 MB.', { name: f.name }), 'error');
        continue;
      }
      setBusy((n) => n + 1);
      try {
        // 1. een pad in Blob (leeg = geen Blob, bijv. lokaal)
        const pr = await fetch('/api/files/path', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: f.name }) });
        const { pathname } = (await pr.json()) as { pathname?: string | null };
        if (!pr.ok) throw new Error('fout');
        let res: Response;
        let file: Attachment;
        if (pathname) {
          // 2. het origineel gaat rechtstreeks vanuit de browser naar Blob, ook als het groter is dan 4,5 MB
          await uploadPresigned(pathname, f, { access: 'private', handleUploadUrl: '/api/files/upload', contentType: f.type });
          file = { name: f.name, mediaType: f.type, data: '' };
          // 3. de AI leest: een foto als kleinere kopie (de AI leest maximaal 5 MB), een pdf uit Blob zelf
          if (f.type === 'application/pdf') {
            res = await fetch('/api/ai/post', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ blobPath: pathname, name: f.name, mediaType: f.type }) });
          } else {
            let copy = await shrinkImage(f);
            if (copy.size > 4.4 * 1024 * 1024) copy = await shrinkImage(f, 1600, 0.7);
            const form = new FormData();
            form.append('file', copy);
            form.append('blobPath', pathname);
            res = await fetch('/api/ai/post', { method: 'POST', body: form });
          }
        } else {
          // zonder Blob blijft het bestand in de gegevens (kleiner dan 4 MB)
          const small = await shrinkImage(f);
          if (small.size > 4 * 1024 * 1024) throw new Error(t('{name}: bestand is groter dan 4 MB. Maak een kleinere scan.', { name: f.name }));
          const form = new FormData();
          form.append('file', small);
          res = await fetch('/api/ai/post', { method: 'POST', body: form });
          file = await readFile(small);
        }
        const data = (await res.json()) as { blobPath?: string; post?: Pick<PostItem, 'sender' | 'letterDate' | 'reference' | 'subject' | 'deadline' | 'text' | 'note'>; error?: string };
        if (!res.ok || !data.post) throw new Error(data.error || 'fout');
        const item: PostItem = { id: uid(), spaceId: space.id, status: 'nieuw', file, blobPath: pathname ?? data.blobPath, ...data.post, createdAt: new Date().toISOString(), createdBy: me.id };
        update((w) => ({ ...w, post: [item, ...(w.post ?? [])] }), `Post ontvangen: ${item.subject || file.name}`);
      } catch (e) {
        toast(e instanceof Error && e.message !== 'fout' ? e.message : t('{name}: de brief kon niet worden gelezen.', { name: f.name }), 'error');
      } finally {
        setBusy((n) => n - 1);
      }
    }
  }

  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const found = archive.filter((x) => {
    const hay = [x.sender, x.subject, x.reference, x.letterDate, formatDate(x.letterDate), x.note, x.text, customerName(x.customerId)].join(' ').toLowerCase();
    return words.every((w) => hay.includes(w));
  });
  const list = tab === 'inbox' ? inbox : found;

  return (
    <>
      <PageHead title={t('Secretariaat')} sub={space?.name} />

      <DropZone className="tk-card tk-upload" multiple accept="application/pdf,image/*" onFiles={add}>
        <p className="tk-muted">{t('Scan de brief of maak er een foto van en voeg hem toe, of sleep het bestand hierheen. De AI leest afzender, datum, kenmerk, onderwerp en termijn uit.')}</p>
        <label className="tk-btn primary">
          {busy > 0 ? t('Bezig met lezen…') : t('+ Brief toevoegen')}
          <input type="file" accept="application/pdf,image/*" multiple hidden disabled={busy > 0} onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
        </label>
      </DropZone>

      <div className="tk-tabs">
        <button className={tab === 'inbox' ? 'active' : ''} onClick={() => setTab('inbox')}>
          {t('Postinbox ({n})', { n: inbox.length })}
        </button>
        <button className={tab === 'archief' ? 'active' : ''} onClick={() => setTab('archief')}>
          {t('Archief ({n})', { n: archive.length })}
        </button>
      </div>

      {tab === 'archief' && <input className="tk-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Zoek op kenmerk, onderwerp, afzender, datum, tekst of notitie')} aria-label={t('Zoeken')} />}

      <section className="tk-card">
        {list.length === 0 ? (
          <Empty>{tab === 'inbox' ? t('De postinbox is leeg.') : q ? t('Geen brieven gevonden.') : t('Nog geen brieven in het archief.')}</Empty>
        ) : (
          <ul className="tk-list">
            {list.map((x) => (
              <li key={x.id}>
                <Link href={`/app/secretariaat/${x.id}`}>
                  <strong>{x.subject || x.file.name}</strong>
                  <small>
                    {[x.sender, x.reference, x.letterDate && formatDate(x.letterDate), customerName(x.customerId)].filter(Boolean).join(' · ')}
                    {x.deadline && ` · ${t('Termijn')} ${formatDate(x.deadline)}`}
                  </small>
                </Link>
                {x.status === 'ticket' ? <span className="tk-pill s-bezig">{t('Ticket')}</span> : x.status === 'gearchiveerd' ? <span className="tk-pill s-klaar">{t('Gearchiveerd')}</span> : <span className="tk-pill s-open">{t('Nieuw')}</span>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
