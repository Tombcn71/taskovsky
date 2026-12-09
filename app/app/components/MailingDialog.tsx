'use client';

import { useState } from 'react';
import type { Customer } from '../lib/types';
import { t } from '../lib/i18n';
import { CLERK_ON } from '@/lib/clerk-config';
import { Modal } from './ui';
import { useToast } from './feedback';

/** Eén mail aan alle aangevinkte klanten: onderwerp, bericht, verzenden. */
export default function MailingDialog({ customers, onClose, onDone }: { customers: Customer[]; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [subject, setSubject] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const noEmail = customers.filter((c) => !c.email);
  const out = customers.filter((c) => c.mailingOptOut);
  const ok = customers.filter((c) => c.email && !c.mailingOptOut);

  async function send() {
    setBusy(true);
    try {
      const res = await fetch('/api/mailing', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ids: customers.map((c) => c.id), subject, text }) });
      const data = (await res.json()) as { sent?: number; error?: string };
      if (!res.ok || data.sent === undefined) throw new Error(data.error || 'fout');
      toast(t('Verstuurd naar {n} klanten', { n: data.sent }));
      onDone();
    } catch (e) {
      toast(e instanceof Error && e.message !== 'fout' ? e.message : t('Versturen is niet gelukt.'), 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open title={t('Mail aan {n} klanten', { n: customers.length })} onClose={onClose}>
      <div className="tk-form">
        <label>
          {t('Onderwerp')}
          <input value={subject} onChange={(e) => setSubject(e.target.value)} />
        </label>
        <label>
          {t('Bericht')}
          <textarea rows={9} value={text} onChange={(e) => setText(e.target.value)} placeholder={t('Beste {naam},')} />
        </label>
        <p className="tk-note">{t('Schrijf {naam} waar de naam van de klant moet komen. Onderaan komt automatisch een afmeldlink.')}</p>
        <p className="tk-note">
          {t('Gaat naar {n} klanten.', { n: ok.length })}
          {noEmail.length > 0 && ` ${t('Geen e-mailadres: {names}.', { names: noEmail.map((c) => c.name).join(', ') })}`}
          {out.length > 0 && ` ${t('Afgemeld: {names}.', { names: out.map((c) => c.name).join(', ') })}`}
        </p>
        {!CLERK_ON && <p className="tk-note">{t('Prototype: versturen werkt alleen als je bent ingelogd.')}</p>}
      </div>
      <div className="tk-actions">
        <button className="tk-btn primary" disabled={busy || !CLERK_ON || ok.length === 0 || !subject.trim() || !text.trim()} onClick={send}>
          {busy ? t('Bezig…') : t('Versturen naar {n} klanten', { n: ok.length })}
        </button>
      </div>
    </Modal>
  );
}
