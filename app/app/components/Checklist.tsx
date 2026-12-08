'use client';

import { useState } from 'react';
import { useWorkspace } from '../lib/store';
import type { ChecklistItem, CustomerLang, Ticket } from '../lib/types';
import { t } from '../lib/i18n';
import { token } from '../lib/tickets';
import FileLink from './FileLink';
import SendToCustomer from './SendToCustomer';
import { useToast } from './feedback';
import { Done, formatDate } from './ui';

const INTRO: Record<string, string> = {
  nl: 'Beste [klantnaam],\n\nVoor "[onderwerp]" hebben wij de volgende stukken van je nodig. Via deze link kun je ze per punt uploaden:\n[link]\n\nMet vriendelijke groet,',
  pl: 'Dzień dobry [klantnaam],\n\nW sprawie „[onderwerp]” potrzebujemy od Ciebie poniższych dokumentów. Możesz je przesłać pod tym linkiem, osobno dla każdego punktu:\n[link]\n\nZ poważaniem,',
  en: 'Dear [klantnaam],\n\nFor "[onderwerp]" we need the following documents from you. You can upload them per item using this link:\n[link]\n\nKind regards,',
};

/** Documenten opvragen met een checklist; de klant uploadt via een link (punt 2). */
export default function Checklist({ ticket, startEditing = false }: { ticket: Ticket; startEditing?: boolean }) {
  const { update, uid, customerFor } = useWorkspace();
  const toast = useToast();
  const customer = customerFor(ticket);
  const [editing, setEditing] = useState(startEditing);
  const [label, setLabel] = useState('');
  const items = ticket.checklist ?? [];
  const lang: CustomerLang = customer?.language ?? 'pl';
  const link = ticket.requestToken && typeof window !== 'undefined' ? `${window.location.origin}/aanleveren/${ticket.requestToken}` : '';
  const ready = items.length > 0 && items.every((i) => i.file);

  const save = (checklist: ChecklistItem[], extra: Partial<Ticket> = {}, log?: string) =>
    update((w) => ({ ...w, tickets: w.tickets.map((x) => (x.id === ticket.id ? { ...x, checklist, ...extra } : x)) }), log);

  function addItem() {
    if (!label.trim()) return;
    save([...items, { id: uid(), label: label.trim() }]);
    setLabel('');
  }

  function request() {
    // wat nog in het veld staat (zonder Enter) hoort er ook bij
    const list = label.trim() ? [...items, { id: uid(), label: label.trim() }] : items;
    if (list.length === 0) return toast(t('Voeg eerst minstens één document toe aan de checklist.'), 'error');
    setLabel('');
    save(list, { requestToken: ticket.requestToken ?? token(), requestSentAt: new Date().toISOString(), status: ticket.status === 'open' ? 'bezig' : ticket.status }, `Documenten opgevraagd: ${ticket.subject}`);
    setEditing(false);
  }

  const message = (INTRO[lang] ?? INTRO.en)
    .replace('[klantnaam]', customer?.contact || customer?.name || '')
    .replace('[onderwerp]', ticket.subject)
    .replace('[link]', `${items.map((i) => `• ${i.label}`).join('\n')}\n\n${link}`);

  if (items.length === 0 && !editing) {
    return (
      <section className="tk-card tk-checklist">
        <header className="tk-pane-head">
          <div>
            <h2>{t('Documenten opvragen')}</h2>
            <p className="tk-muted">{t('Maak een checklist. De klant krijgt één bericht met een link en uploadt per punt een bestand.')}</p>
          </div>
          <button className="tk-btn outline" onClick={() => setEditing(true)}>
            {t('Documenten opvragen')}
          </button>
        </header>
      </section>
    );
  }

  return (
    <section className="tk-card tk-checklist">
      <header className="tk-pane-head">
        <h2>{t('Checklist')}</h2>
        {ready ? <Done>{t('Documenten klaar voor controle')}</Done> : ticket.requestSentAt && <span className="tk-pill s-bezig">{t('Opgevraagd op {date}', { date: formatDate(ticket.requestSentAt) })}</span>}
      </header>
      <ul className="tk-list">
        {items.map((i) => (
          <li key={i.id}>
            <div>
              <strong>{i.label}</strong>
              <small>{i.file ? `${t('Ontvangen')} · ${i.file.name}${i.uploadedAt ? ` · ${formatDate(i.uploadedAt)}` : ''}` : t('Nog niet ontvangen')}</small>
            </div>
            <div className="tk-actions">
              {i.file && <FileLink file={i.file} label={t('Bekijken')} />}
              {!i.file && (
                <button className="tk-btn danger" onClick={() => save(items.filter((x) => x.id !== i.id))} aria-label={t('Verwijderen')}>
                  ×
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
      <form
        className="tk-inline-add"
        onSubmit={(e) => {
          e.preventDefault();
          addItem();
        }}
      >
        <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder={t('+ Document toevoegen, bijv. Aanslag inkomstenbelasting 2025')} />
        <button className="tk-btn" disabled={!label.trim()}>
          {t('Toevoegen')}
        </button>
      </form>
      <p className="tk-note">{t('Je kunt meer documenten onder elkaar zetten: typ er een en druk op Enter of Toevoegen.')}</p>
      {!ticket.requestToken ? (
        <div className="tk-actions">
          <button className="tk-btn primary" onClick={request}>
            {t('Link maken voor de klant')}
          </button>
        </div>
      ) : (
        <div className="tk-request">
          <label>
            {t('Bericht aan de klant')} ({t('in het')} {lang.toUpperCase()})
            <textarea rows={7} readOnly value={message} />
          </label>
          <div className="tk-actions">
            <SendToCustomer ticket={ticket} subject={ticket.subject} text={message} onSent={() => save(items, { requestSentAt: new Date().toISOString() })} />
            <button
              className="tk-btn"
              onClick={() =>
                navigator.clipboard
                  .writeText(message)
                  .then(() => toast(t('Gekopieerd')))
                  .catch(() => toast(t('Kopiëren lukte niet.'), 'error'))
              }
            >
              {t('Bericht kopiëren')}
            </button>
            <a className="tk-btn" href={link} target="_blank" rel="noreferrer">
              {t('Klantweergave openen')}
            </a>
          </div>
        </div>
      )}
    </section>
  );
}
