'use client';

import { useState } from 'react';
import { useWorkspace } from '../lib/store';
import type { CustomerLang, Ticket } from '../lib/types';
import { t } from '../lib/i18n';
import { CUSTOMER_LANGS, langLabel } from '../lib/customers';
import { dayStr } from '../lib/time';
import { fillMessage, fmtDateIn, suggestMessage, ticketType, token } from '../lib/tickets';
import { useToast } from './feedback';
import { Modal } from './ui';

const inDays = (n: number) => dayStr(new Date(Date.now() + n * 86400000));

/** Sluiten: afsluitbericht (in de taal van de klant), eventueel vervolgticket en beoordeling (punt 5 en 6). */
export default function CloseTicket({ ticket, open, onClose }: { ticket: Ticket; open: boolean; onClose: () => void }) {
  const { ws, me, update, uid, customerOf } = useWorkspace();
  const toast = useToast();
  const customer = customerOf(ticket.clientId);
  const type = ticketType(ticket.type);
  const messages = ws.templates.filter((x) => x.kind === 'bericht');
  const approvedDocs = ws.docs.filter((d) => d.ticketId === ticket.id && d.status === 'goedgekeurd');

  const [followUp, setFollowUp] = useState(Boolean(type.followUp));
  const [followTitle, setFollowTitle] = useState(type.followUp ?? '');
  const [followDate, setFollowDate] = useState(inDays(14));
  const [docId, setDocId] = useState(approvedDocs[0]?.id ?? '');
  const [lang, setLang] = useState<CustomerLang>(customer?.language ?? 'pl');
  const [tplId, setTplId] = useState(suggestMessage(ws.templates, ticket.type)?.id ?? '');
  const [askRating, setAskRating] = useState(type.askRating);
  const tpl = messages.find((x) => x.id === tplId);
  const raw = tpl?.texts?.[lang] ?? '';
  const sentDoc = ws.docs.find((d) => d.id === docId);
  const filled = (text: string) =>
    fillMessage(text, {
      klantnaam: customer?.contact || customer?.name || t('klant'),
      verzenddatum: fmtDateIn(sentDoc?.createdAt ?? new Date().toISOString(), lang),
      controledatum: followUp ? fmtDateIn(followDate, lang) : '',
    });
  const [text, setText] = useState<string | null>(null);
  const message = text ?? filled(raw);
  const missing = Boolean(tpl) && !raw;

  function confirmClose() {
    if (!message.trim()) return toast(t('Schrijf een afsluitbericht of kies een sjabloon.'), 'error');
    const ratingToken = askRating ? token() : undefined;
    const now = new Date().toISOString();
    const follow: Ticket | undefined = followUp
      ? {
          id: uid(),
          clientId: ticket.clientId,
          subject: followTitle || t('Reactie volgen'),
          message: `${t('Vervolg op')}: ${ticket.subject}`,
          status: 'wachten',
          createdAt: now,
          letters: [],
          assigneeId: ticket.assigneeId ?? me.id,
          type: 'reactie-volgen',
          parentId: ticket.id,
          followUpDate: followDate,
          docId: docId || undefined,
          nextStep: t('Controleren of de instantie heeft gereageerd'),
        }
      : undefined;
    update(
      (w) => ({
        ...w,
        tickets: [
          ...(follow ? [follow] : []),
          ...w.tickets.map((x) =>
            x.id === ticket.id ? { ...x, status: 'afgehandeld' as const, closedAt: now, closingMessage: message, ratingRequested: askRating, ratingToken, docId: docId || x.docId } : x,
          ),
        ],
      }),
      follow ? `Ticket gesloten, vervolg gepland: ${ticket.subject}` : `Ticket afgehandeld: ${ticket.subject}`,
    );
    onClose();
  }

  return (
    <Modal open={open} title={t('Ticket sluiten')} onClose={onClose}>
      <div className="tk-form tk-close">
        <fieldset className="tk-plan">
          <legend>{t('Vervolg')}</legend>
          <label className="tk-check">
            <input type="checkbox" checked={followUp} onChange={(e) => setFollowUp(e.target.checked)} />
            <span>{t('Vervolgticket maken')}</span>
          </label>
          {followUp && (
            <div className="tk-grid-2">
              <label>
                {t('Titel vervolgticket')}
                <input value={followTitle} onChange={(e) => setFollowTitle(e.target.value)} placeholder={t('Reactie Belastingdienst volgen')} />
              </label>
              <label>
                {t('Controledatum')}
                <input type="date" value={followDate} onChange={(e) => setFollowDate(e.target.value)} />
              </label>
              {approvedDocs.length > 0 && (
                <label className="tk-span-2">
                  {t('Verzonden document')}
                  <select value={docId} onChange={(e) => setDocId(e.target.value)}>
                    <option value="">—</option>
                    {approvedDocs.map((d) => (
                      <option key={d.id} value={d.id}>
                        {ws.templates.find((x) => x.id === d.templateId)?.name ?? t('Document')}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          )}
        </fieldset>

        <div className="tk-grid-2">
          <label>
            {t('Bericht')}
            <select
              value={tplId}
              onChange={(e) => {
                setTplId(e.target.value);
                setText(null);
              }}
            >
              {messages.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
              <option value="">{t('Eigen bericht')}</option>
            </select>
          </label>
          <label>
            {t('Taal van het bericht')}
            <select
              value={lang}
              onChange={(e) => {
                setLang(e.target.value as CustomerLang);
                setText(null);
              }}
            >
              {CUSTOMER_LANGS.map((l) => (
                <option key={l.code} value={l.code}>
                  {t(l.label)}
                  {customer?.language === l.code ? ` (${t('voorkeur klant')})` : ''}
                </option>
              ))}
            </select>
          </label>
        </div>
        {missing && <p className="tk-warning">{t('Dit sjabloon heeft geen tekst in het {lang}. Vul de tekst hieronder aan of kies een andere taal.', { lang: t(langLabel(lang)) })}</p>}
        <label>
          {t('Voorvertoning')}
          <textarea rows={8} value={message} onChange={(e) => setText(e.target.value)} />
        </label>

        <label className="tk-check tk-rating-toggle">
          <input type="checkbox" checked={askRating} onChange={(e) => setAskRating(e.target.checked)} />
          <span>
            <strong>{t('Vraag om een beoordeling')}</strong>
            <small>{t(type.ratingQuestion)}</small>
          </span>
        </label>

        <div className="tk-actions">
          <button className="tk-btn primary" onClick={confirmClose}>
            {t(followUp ? 'Sluiten en vervolgticket maken' : 'Sluiten')}
          </button>
          <button className="tk-btn" onClick={onClose}>
            {t('Annuleren')}
          </button>
        </div>
      </div>
    </Modal>
  );
}
