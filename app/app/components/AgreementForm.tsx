'use client';

import { useState, type FormEvent } from 'react';
import { useWorkspace } from '../lib/store';
import type { Agreement, AgreementGroup, Attachment } from '../lib/types';
import { AGREEMENT_LABELS, AGREEMENT_TYPES } from '../lib/customers';
import { t } from '../lib/i18n';
import { MAX_UPLOAD, readFile } from './forms';
import { useToast } from './feedback';
import DropZone from './DropZone';

/** Overeenkomst handmatig toevoegen (bijv. een oudere, op papier getekende overeenkomst). */
export default function AgreementForm({ customerId, group, onDone }: { customerId: string; group: AgreementGroup; onDone: () => void }) {
  const { update, uid } = useWorkspace();
  const toast = useToast();
  const [a, setA] = useState({ type: AGREEMENT_TYPES[group][0] as string, title: '', subject: '', signedAt: '', employee: '' });
  const [file, setFile] = useState<Attachment | undefined>();

  async function pick(f: File | undefined) {
    if (!f) return;
    if (f.size > MAX_UPLOAD) return toast(t('Bestand is groter dan 3 MB.'), 'error');
    setFile(await readFile(f));
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const row: Agreement = {
      id: uid(),
      customerId,
      group,
      type: a.type,
      title: a.title || t(AGREEMENT_LABELS[a.type]),
      subject: a.subject,
      signedAt: a.signedAt,
      employee: a.type === 'arbeid' ? a.employee : undefined,
      file,
    };
    update((w) => ({ ...w, agreements: [...(w.agreements ?? []), row] }), `Overeenkomst toegevoegd: ${row.title}`);
    onDone();
  }

  return (
    <form className="tk-form" onSubmit={submit}>
      <div className="tk-grid-2">
        <label>
          {t('Soort')}
          <select value={a.type} onChange={(e) => setA({ ...a, type: e.target.value })}>
            {AGREEMENT_TYPES[group].map((x) => (
              <option key={x} value={x}>
                {t(AGREEMENT_LABELS[x])}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('Datum ondertekening')}
          <input type="date" value={a.signedAt} onChange={(e) => setA({ ...a, signedAt: e.target.value })} />
        </label>
        <label>
          {t('Naam')}
          <input value={a.title} onChange={(e) => setA({ ...a, title: e.target.value })} placeholder={t(AGREEMENT_LABELS[a.type])} />
        </label>
        <label>
          {t('Betreft')}
          <input value={a.subject} onChange={(e) => setA({ ...a, subject: e.target.value })} placeholder={t('Bijv. VW Transporter')} />
        </label>
        {a.type === 'arbeid' && (
          <label className="tk-span-2">
            {t('Personeelslid')}
            <input value={a.employee} onChange={(e) => setA({ ...a, employee: e.target.value })} required />
          </label>
        )}
        <DropZone className="tk-span-2" accept="application/pdf,image/png,image/jpeg" hint onFiles={(f) => pick(f[0])}>
          <label>
            {t('Bestand (pdf, max. 3 MB)')}
            <input type="file" accept="application/pdf,image/png,image/jpeg" onChange={(e) => pick(e.target.files?.[0])} />
          </label>
        </DropZone>
      </div>
      <button className="tk-btn primary">{t('Opslaan')}</button>
    </form>
  );
}
