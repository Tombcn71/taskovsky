'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { matchCustomer } from '../../lib/match';
import { useWorkspace } from '../../lib/store';
import { useConfirm, useToast } from '../../components/feedback';
import PostFileLink from '../../components/PostFileLink';
import PostPreview from '../../components/PostPreview';
import CustomerForm from '../../components/CustomerForm';
import { Empty, Modal, formatDate } from '../../components/ui';
import type { PostItem, Ticket } from '../../lib/types';
import { t } from '../../lib/i18n';

/** Een binnengekomen brief beoordelen: gegevens controleren, aan een klant koppelen en archiveren of opvolgen. */
export default function PostDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { ws, me, update, uid } = useWorkspace();
  const toast = useToast();
  const confirm = useConfirm();
  const item = (ws.post ?? []).find((x) => x.id === id);
  const [checked, setChecked] = useState(false);
  const [target, setTarget] = useState('');
  const [newCustomer, setNewCustomer] = useState(false);
  // nog geen klant gekozen? Eén keer proberen te koppelen op het nummer of de naam op de brief
  const tried = useRef('');
  const match = item ? matchCustomer(item, ws.customers.filter((c) => c.spaceId === item.spaceId)) : undefined;
  useEffect(() => {
    if (!item || item.status !== 'nieuw' || item.customerId || !match || tried.current === item.id) return;
    tried.current = item.id;
    update((w) => ({ ...w, post: (w.post ?? []).map((x) => (x.id === item.id ? { ...x, customerId: match.id } : x)) }));
  }, [item, match, update]);
  if (!item) return <Empty>{t('Brief niet gevonden.')}</Empty>;

  const isNew = item.status === 'nieuw';
  const customers = ws.customers.filter((c) => c.spaceId === item.spaceId);
  const customer = customers.find((c) => c.id === item.customerId);
  const open = ws.tickets.filter((x) => x.customerId === item.customerId && x.status !== 'afgehandeld');
  const blocked = !item.customerId || !item.note.trim() || (Boolean(item.deadline) && !checked);
  const patch = (p: Partial<PostItem>) => update((w) => ({ ...w, post: (w.post ?? []).map((x) => (x.id === id ? { ...x, ...p } : x)) }));
  const field = (k: 'sender' | 'reference' | 'subject' | 'note' | 'letterDate' | 'deadline') => ({ value: item[k], onChange: (e: { target: { value: string } }) => patch({ [k]: e.target.value }) });
  const summary = `${t('Brief van {sender}', { sender: item.sender || '—' })}${item.letterDate ? ` (${formatDate(item.letterDate)})` : ''}${item.reference ? `, ${t('kenmerk')} ${item.reference}` : ''}`;

  function archive() {
    update((w) => ({ ...w, post: (w.post ?? []).map((x) => (x.id === id ? { ...x, status: 'gearchiveerd' } : x)) }), `Brief gearchiveerd: ${item!.subject}`);
    toast(t('Brief gearchiveerd'));
    router.push('/app/secretariaat');
  }

  function makeTicket() {
    const now = new Date().toISOString();
    const ticket: Ticket = {
      id: uid(),
      clientId: '',
      customerId: item!.customerId,
      subject: item!.subject || item!.file.name,
      message: `${item!.note.trim()}\n\n${summary}`,
      status: 'open',
      priority: 'normaal',
      dueDate: item!.deadline || undefined,
      assigneeId: me.id,
      seenAt: now,
      createdAt: now,
      letters: [],
      postIds: [id],
    };
    update((w) => ({ ...w, tickets: [ticket, ...w.tickets], post: (w.post ?? []).map((x) => (x.id === id ? { ...x, status: 'ticket', ticketId: ticket.id } : x)) }), `Ticket aangemaakt uit brief: ${ticket.subject}`);
    toast(t('Ticket aangemaakt'));
    router.push(`/app/tickets/${ticket.id}`);
  }

  function link() {
    const tk = ws.tickets.find((x) => x.id === target);
    if (!tk) return;
    const now = new Date().toLocaleString('nl-NL');
    update(
      (w) => ({
        ...w,
        tickets: w.tickets.map((x) =>
          x.id === tk.id
            ? {
                ...x,
                message: `${x.message}\n\n— ${t('Brief ontvangen')} (${now}):\n${item!.note.trim()}\n${summary}`,
                postIds: [...(x.postIds ?? []), id],
                // een nieuwe brief maakt het ticket weer open en nieuw
                status: x.status === 'afgehandeld' || x.status === 'wachten' ? 'open' : x.status,
                seenAt: undefined,
              }
            : x,
        ),
        post: (w.post ?? []).map((x) => (x.id === id ? { ...x, status: 'ticket', ticketId: tk.id } : x)),
      }),
      `Brief gekoppeld aan ticket: ${tk.subject}`,
    );
    toast(t('Brief gekoppeld aan het ticket'));
    router.push(`/app/tickets/${tk.id}`);
  }

  async function remove() {
    if (!(await confirm({ title: t('Brief verwijderen'), text: t('De brief en de notitie worden verwijderd.'), confirmLabel: t('Verwijderen'), danger: true }))) return;
    update((w) => ({ ...w, post: (w.post ?? []).filter((x) => x.id !== id) }), `Brief verwijderd: ${item!.subject}`);
    router.push('/app/secretariaat');
  }

  return (
    <div className="tk-ticketpage">
      <Link href="/app/secretariaat" className="tk-back">
        {t('← Secretariaat')}
      </Link>
      <header className="tk-tkhead">
        <div>
          <h1>{item.subject || item.file.name}</h1>
          <p className="tk-muted">
            {item.sender || '—'} · {item.status === 'nieuw' ? t('Nieuw') : item.status === 'ticket' ? t('Ticket') : t('Gearchiveerd')}
            {item.ticketId && (
              <>
                {' · '}
                <Link href={`/app/tickets/${item.ticketId}`}>{t('Naar het ticket')}</Link>
              </>
            )}
          </p>
        </div>
        <div className="tk-actions">
          <PostFileLink item={item} label={t('Origineel bekijken')} />
        </div>
      </header>

      <div className="tk-post-split">
        <div className="tk-post-main">
      <section className="tk-card">
        <p className="tk-muted">{t('Vergelijk de gegevens met de originele brief en pas ze zo nodig aan.')}</p>
        <div className="tk-form">
          <div className="tk-grid-2">
            <label>
              {t('Afzender')}
              <input {...field('sender')} />
            </label>
            <label>
              {t('Briefdatum')}
              <input type="date" {...field('letterDate')} />
            </label>
            <label>
              {t('Kenmerk')}
              <input {...field('reference')} />
            </label>
            <label>
              {t('Betreft')}
              <input {...field('subject')} />
            </label>
            <label>
              {t('Termijn')}
              <input type="date" {...field('deadline')} />
            </label>
            <label>
              {t('Klant')}
              <select value={item.customerId ?? ''} onChange={(e) => { if (e.target.value === '__new') return setNewCustomer(true); patch({ customerId: e.target.value || undefined }); setTarget(''); }}>
                <option value="">{t('— Kies een klant —')}</option>
                <option value="__new">{t('+ Nieuwe klant toevoegen')}</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {isNew && match && item.customerId === match.id && <small className="tk-muted">{t('Automatisch herkend aan het nummer of de naam. Controleer of dit klopt.')}</small>}
            </label>
          </div>
          <label>
            {t('Notitie')}
            <textarea rows={3} {...field('note')} placeholder={t('Bijv. bevestiging ontvangst btw-aangifte Q3')} />
          </label>
          <p className="tk-note">{t('De AI stelt een notitie voor. Pas hem aan als dat nodig is: waar gaat de brief over en waarvoor bewaar of volg je hem? Zo vind je hem later terug.')}</p>
        </div>
      </section>

      {item.deadline && isNew && (
        <section className="tk-card tk-notice">
          <label className="tk-check">
            <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
            <span>{t('Ik heb de termijn ({date}) gecontroleerd aan de hand van de brief.', { date: formatDate(item.deadline) })}</span>
          </label>
        </section>
      )}

      {isNew && (
        <section className="tk-card tk-reply">
          <h2>{t('Wat doen we met deze brief?')}</h2>
          {blocked && <p className="tk-muted">{t('Kies eerst een klant en schrijf een korte notitie{check}.', { check: item.deadline ? ` ${t('en controleer de termijn')}` : '' })}</p>}
          <div className="tk-actions">
            <button className="tk-btn" disabled={blocked} onClick={archive}>
              {t('Archiveren')}
            </button>
            <button className="tk-btn primary" disabled={blocked} onClick={makeTicket}>
              {t('Ticket aanmaken')}
            </button>
          </div>
          <div className="tk-assign">
            <select value={target} onChange={(e) => setTarget(e.target.value)} aria-label={t('Koppelen aan bestaand ticket')} disabled={!customer || open.length === 0}>
              <option value="">{!customer ? t('Kies eerst een klant') : open.length === 0 ? t('Geen open tickets voor deze klant') : t('— Koppelen aan bestaand ticket —')}</option>
              {open.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.subject}
                </option>
              ))}
            </select>
            <button className="tk-btn" disabled={blocked || !target} onClick={link}>
              {t('Koppelen')}
            </button>
          </div>
        </section>
      )}

      <details className="tk-card tk-details">
        <summary>
          <strong>{t('Uitgelezen tekst')}</strong>
        </summary>
        <div className="tk-details-body">
          <textarea rows={12} value={item.text} onChange={(e) => patch({ text: e.target.value })} />
          <p className="tk-note">{t('Woorden uit deze tekst zijn doorzoekbaar in het archief.')}</p>
        </div>
      </details>

      <div className="tk-actions">
        <button className="tk-btn" onClick={remove}>
          {t('Verwijderen')}
        </button>
      </div>
        </div>
        <aside className="tk-post-side">
          <PostPreview item={item} />
        </aside>
      </div>

      <Modal open={newCustomer} title={t('Nieuwe klant')} onClose={() => setNewCustomer(false)}>
        <CustomerForm
          onDone={(cid) => {
            patch({ customerId: cid });
            setTarget('');
            setNewCustomer(false);
          }}
        />
      </Modal>
    </div>
  );
}
