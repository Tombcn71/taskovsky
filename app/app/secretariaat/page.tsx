'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useWorkspace } from '../lib/store';
import { useToast } from '../components/feedback';
import { Empty, PageHead, formatDate } from '../components/ui';
import { readFile } from '../components/forms';
import type { PostItem } from '../lib/types';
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

  async function add(files: FileList | null) {
    if (!files || !space) return;
    for (const f of Array.from(files)) {
      if (!OK.includes(f.type)) {
        toast(t('{name}: upload een pdf of afbeelding.', { name: f.name }), 'error');
        continue;
      }
      if (f.size > 4 * 1024 * 1024) {
        toast(t('{name}: bestand is groter dan 4 MB.', { name: f.name }), 'error');
        continue;
      }
      setBusy((n) => n + 1);
      try {
        const form = new FormData();
        form.append('file', f);
        const res = await fetch('/api/ai/post', { method: 'POST', body: form });
        const data = (await res.json()) as { blobPath?: string; post?: Pick<PostItem, 'sender' | 'letterDate' | 'reference' | 'subject' | 'deadline' | 'text' | 'note'>; error?: string };
        if (!res.ok || !data.post) throw new Error(data.error || 'fout');
        // het bestand staat in Blob; zonder Blob (lokaal) houden we het in de gegevens
        const file = data.blobPath ? { name: f.name, mediaType: f.type, data: '' } : await readFile(f);
        const item: PostItem = { id: uid(), spaceId: space.id, status: 'nieuw', file, blobPath: data.blobPath, ...data.post, createdAt: new Date().toISOString(), createdBy: me.id };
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

      <section className="tk-card tk-upload">
        <p className="tk-muted">{t('Scan de brief of maak er een foto van en voeg hem toe. De AI leest afzender, datum, kenmerk, onderwerp en termijn uit.')}</p>
        <label className="tk-btn primary">
          {busy > 0 ? t('Bezig met lezen…') : t('+ Brief toevoegen')}
          <input type="file" accept="application/pdf,image/*" multiple hidden disabled={busy > 0} onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
        </label>
      </section>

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
