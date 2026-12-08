'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useWorkspace } from '../../lib/store';
import type { Attachment, Ticket, TicketStatus } from '../../lib/types';
import TicketDocs, { DocMenu } from '../../components/TicketDocs';
import TimeTracker from '../../components/TimeTracker';
import CloseTicket from '../../components/CloseTicket';
import ReplyBox from '../../components/ReplyBox';
import SendToCustomer from '../../components/SendToCustomer';
import ArchiveFile from '../../components/ArchiveFile';
import PostPreview from '../../components/PostPreview';
import PostFileLink from '../../components/PostFileLink';
import Checklist from '../../components/Checklist';
import CustomerPicker from '../../components/CustomerPicker';
import FileLink from '../../components/FileLink';
import { useConfirm, useToast } from '../../components/feedback';
import { removeTicket } from '../../lib/ticketdelete';
import { Empty, formatDate, ticketLabel } from '../../components/ui';
import { closeBlock } from '../../lib/time';
import { TICKET_TYPES, ticketType } from '../../lib/tickets';
import { t } from '../../lib/i18n';

export default function TicketDetail() {
  const { id } = useParams<{ id: string }>();
  const { ws, update, memberName, customerFor, isOwner } = useWorkspace();
  const toast = useToast();
  const confirm = useConfirm();
  const router = useRouter();
  const [closing, setClosing] = useState(false);
  const [panel, setPanel] = useState<'' | 'opvragen' | 'tijd'>('');
  const [doneText, setDoneText] = useState('');
  const [reply, setReply] = useState('');
  const [shown, setShown] = useState<{ file: Attachment; blobPath?: string } | null>(null);
  const ticket = ws.tickets.find((x) => x.id === id);
  // geopend = niet meer nieuw
  useEffect(() => {
    if (ticket && !ticket.seenAt) update((w) => ({ ...w, tickets: w.tickets.map((x) => (x.id === ticket.id ? { ...x, seenAt: new Date().toISOString() } : x)) }));
  }, [ticket, update]);
  if (!ticket) return <Empty>{t('Ticket niet gevonden.')}</Empty>;

  const project = ws.clients.find((c) => c.id === ticket.clientId);
  const customer = customerFor(ticket);
  const parent = ticket.parentId ? ws.tickets.find((x) => x.id === ticket.parentId) : undefined;
  const followUps = ws.tickets.filter((x) => x.parentId === ticket.id);
  const closed = ticket.status === 'afgehandeld';
  const hasTime = (ws.timeEntries ?? []).some((e) => e.ticketId === ticket.id);
  const patch = (p: Partial<Ticket>, log?: string) => update((w) => ({ ...w, tickets: w.tickets.map((x) => (x.id === id ? { ...x, ...p } : x)) }), log);

  async function remove() {
    if (!(await confirm({ title: t('Ticket verwijderen'), text: t('"{subject}" en de bijbehorende tijdboekingen, taken en documenten worden verwijderd. Gekoppelde brieven blijven in het klantarchief. Dit kan niet ongedaan worden gemaakt.', { subject: ticket!.subject }), confirmLabel: t('Verwijderen'), danger: true }))) return;
    update((w) => removeTicket(w, id), `Ticket verwijderd: ${ticket!.subject}`);
    toast(t('Ticket verwijderd'));
    router.push('/app/tickets');
  }

  function startClose() {
    // sluiten kan alleen met geboekte tijd en zonder lopende timer
    const block = closeBlock(ws, id);
    if (block) {
      toast(t(block === 'running' ? 'Stop eerst de timer op dit ticket en sla de tijd op.' : 'Registreer tijd om dit ticket te sluiten.'), 'error');
      setPanel('tijd');
      return;
    }
    setClosing(true);
  }

  const autoDone = [
    ...ws.docs.filter((d) => d.ticketId === id && d.status === 'goedgekeurd').map((d) => `${t('Goedgekeurd')}: ${ws.templates.find((x) => x.id === d.templateId)?.name ?? t('Document')}`),
    ...(ticket.checklist ?? []).filter((c) => c.file).map((c) => `${t('Ontvangen')}: ${c.label}`),
  ];
  const waiting = [
    ...(ticket.checklist ?? []).filter((c) => !c.file).map((c) => c.label),
    ...(ticket.status === 'wachten' ? [t('Reactie van de instantie (controle {date})', { date: ticket.followUpDate ? formatDate(ticket.followUpDate) : '—' })] : []),
  ];
  const summary = [memberName(ticket.assigneeId ?? '') !== '—' ? memberName(ticket.assigneeId ?? '') : t('Geen verantwoordelijke'), t(ticket.priority === 'hoog' ? 'Hoog' : ticket.priority === 'laag' ? 'Laag' : 'Normaal'), ticket.dueDate ? `${t('Termijn')} ${formatDate(ticket.dueDate)}` : ''].filter(Boolean).join(' · ');

  // brieven uit het Secretariaat bij dit ticket: de gekozen (of eerste) brief staat rechts in beeld
  const letters = (ticket.postIds ?? []).map((pid) => ws.post?.find((x) => x.id === pid)).filter((x) => x !== undefined);

  const page = (
    <div className="tk-ticketpage">
      <Link href="/app/tickets" className="tk-back">
        {t('← Tickets')}
      </Link>

      {/* 1. kop: wat, voor wie, hoe staat het ervoor, en één knop */}
      <header className="tk-tkhead">
        <div>
          <h1>{ticket.subject}</h1>
          <p className="tk-muted">
            {customer ? <Link href={`/app/klanten/${customer.id}`}>{customer.name}</Link> : t('Geen klant gekoppeld')}
            {project && <> · {project.name}</>} · {formatDate(ticket.createdAt)}
          </p>
        </div>
        <div className="tk-actions tk-desk">
          {closed ? (
            <>
              <span className="tk-pill s-klaar">{ticketLabel('afgehandeld')}</span>
              <button className="tk-btn" onClick={() => patch({ status: 'bezig', closedAt: undefined }, `Ticket heropend: ${ticket.subject}`)}>
                {t('Heropenen')}
              </button>
            </>
          ) : (
            <>
              <select className="tk-status-select" value={ticket.status} onChange={(e) => patch({ status: e.target.value as TicketStatus }, `Ticketstatus → ${ticketLabel(e.target.value as TicketStatus)}`)} aria-label={t('Status')}>
                {(['open', 'bezig', 'wachten'] as TicketStatus[]).map((s) => (
                  <option key={s} value={s}>
                    {ticketLabel(s)}
                  </option>
                ))}
              </select>
              <button className="tk-btn primary" onClick={startClose}>
                {t('Klaar')}
              </button>
            </>
          )}
        </div>
      </header>

      {ticket.newCustomer && customer && (
        <p className="tk-notice">
          {t('Nieuwe klant automatisch aangemaakt uit deze mail.')} <Link href={`/app/klanten/${customer.id}`}>{t('Vul de gegevens aan')}</Link>
        </p>
      )}

      {/* 2. het bericht van de klant */}
      <section className="tk-card tk-bigmessage">
        <p className="tk-message">{ticket.message || '—'}</p>
        {ticket.attachment && (
          <p className="tk-file">
            <span>📄 {ticket.attachment.name}</span>
            <button type="button" className="tk-btn" onClick={() => setShown({ file: ticket.attachment! })}>
              {t('Bekijken')}
            </button>
            <ArchiveFile ticket={ticket} file={ticket.attachment} />
          </p>
        )}
        {(ticket.files ?? []).map((f) => (
          <p key={f.name} className="tk-file">
            <span>📄 {f.name}</span>
            <button type="button" className="tk-btn" onClick={() => setShown({ file: f })}>
              {t('Bekijken')}
            </button>
            <ArchiveFile ticket={ticket} file={f} />
          </p>
        ))}
      </section>

      {(ticket.postIds ?? []).map((pid) => ws.post?.find((x) => x.id === pid)).filter((x) => x !== undefined).map((x) => (
        <section key={x.id} className="tk-card">
          <p className="tk-file">
            <span>
              ✉️ <Link href={`/app/secretariaat/${x.id}`}>{x.subject || x.file.name}</Link>
              <span className="tk-muted"> · {[x.sender, x.reference, x.letterDate && formatDate(x.letterDate)].filter(Boolean).join(' · ')}</span>
            </span>
            <button type="button" className="tk-btn" onClick={() => setShown(x)}>
              {t('Bekijken')}
            </button>
          </p>
        </section>
      ))}

      {closed && ticket.closingMessage && (
        <section className="tk-card">
          <header className="tk-pane-head">
            <h2>{t('Afsluitbericht')}</h2>
            <button
              className="tk-btn"
              onClick={() =>
                navigator.clipboard
                  .writeText(`${ticket.closingMessage ?? ''}${ticket.ratingRequested && ticket.ratingToken ? `\n\n${t(ticketType(ticket.type).ratingQuestion)}\n${window.location.origin}/beoordeling/${ticket.ratingToken}` : ''}`)
                  .then(() => toast(t('Gekopieerd')))
                  .catch(() => toast(t('Kopiëren lukte niet.'), 'error'))
              }
            >
              {t('Kopiëren')}
            </button>
          </header>
          <p className="tk-message">{ticket.closingMessage}</p>
          <div className="tk-actions">
            <SendToCustomer
              ticket={ticket}
              subject={ticket.subject}
              text={`${ticket.closingMessage}${ticket.ratingRequested && ticket.ratingToken ? `\n\n${t(ticketType(ticket.type).ratingQuestion)}\n${typeof window === 'undefined' ? '' : window.location.origin}/beoordeling/${ticket.ratingToken}` : ''}`}
            />
          </div>
        </section>
      )}

      {!closed && <ReplyBox ticket={ticket} />}

      {/* 3. drie knoppen: dit kun je met dit ticket doen */}
      {!closed && (
        <div className="tk-tkactions tk-desk">
          <DocMenu ticketId={ticket.id} />
          <button className="tk-btn outline" onClick={() => setPanel(panel === 'opvragen' ? '' : 'opvragen')}>
            {t('Documenten opvragen')}
          </button>
          <button className="tk-btn outline" onClick={() => setPanel(panel === 'tijd' ? '' : 'tijd')}>
            {t('Tijd boeken')}
          </button>
        </div>
      )}

      {/* 4. alleen zichtbaar als er iets in staat of als je erom vraagt */}
      <div className="tk-desk tk-ticketmore">
        {((ticket.checklist ?? []).length > 0 || panel === 'opvragen') && <Checklist ticket={ticket} startEditing={panel === 'opvragen'} />}
        {(hasTime || panel === 'tijd') && <TimeTracker ticketId={ticket.id} initialAdding={panel === 'tijd' && !hasTime} />}
        <TicketDocs ticket={ticket} />
      </div>

      {/* 5. de rest, dichtgeklapt */}
      {isOwner && !closed && (
        <label className="tk-card tk-phone-only tk-massign">
          {t('Toewijzen aan')}
          <select value={ticket.assigneeId ?? ''} onChange={(e) => patch({ assigneeId: e.target.value || undefined }, `Verantwoordelijke: ${memberName(e.target.value)}`)}>
            <option value="">—</option>
            {ws.members
              .filter((m) => m.status === 'actief')
              .map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
          </select>
        </label>
      )}

      <details className="tk-card tk-details tk-desk">
        <summary>
          <strong>{t('Details')}</strong>
          <span className="tk-muted">{summary}</span>
        </summary>
        <div className="tk-details-body">
          <div className={customer ? 'tk-handover-customer' : 'tk-handover-customer missing'}>
            {!customer && <strong>{t('Dit ticket is nog niet aan een klant gekoppeld.')}</strong>}
            <CustomerPicker customerId={ticket.customerId ?? customer?.id} clientId={ticket.clientId} onChange={(v) => patch({ customerId: v.customerId, clientId: v.clientId })} />
          </div>
          <div className="tk-handover-meta">
            <label>
              {t('Verantwoordelijke')}
              <select value={ticket.assigneeId ?? ''} onChange={(e) => patch({ assigneeId: e.target.value || undefined }, `Verantwoordelijke: ${memberName(e.target.value)}`)}>
                <option value="">—</option>
                {ws.members
                  .filter((m) => m.status === 'actief')
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              {t('Prioriteit')}
              <select value={ticket.priority ?? 'normaal'} onChange={(e) => patch({ priority: e.target.value as Ticket['priority'] })}>
                <option value="hoog">{t('Hoog')}</option>
                <option value="normaal">{t('Normaal')}</option>
                <option value="laag">{t('Laag')}</option>
              </select>
            </label>
            <label>
              {t('Termijn')}
              <input type="date" value={ticket.dueDate ?? ''} onChange={(e) => patch({ dueDate: e.target.value || undefined })} />
            </label>
            <label>
              {t('Soort ticket')}
              <select value={ticket.type ?? 'overig'} onChange={(e) => patch({ type: e.target.value })}>
                {TICKET_TYPES.map((x) => (
                  <option key={x.id} value={x.id}>
                    {t(x.name)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {(parent || followUps.length > 0) && (
            <p className="tk-muted">
              {parent && (
                <>
                  {t('Vervolg op')}: <Link href={`/app/tickets/${parent.id}`}>{parent.subject}</Link>{' '}
                </>
              )}
              {followUps.map((f) => (
                <span key={f.id}>
                  {t('Vervolgticket')}: <Link href={`/app/tickets/${f.id}`}>{f.subject}</Link> ({ticketLabel(f.status)}){' '}
                </span>
              ))}
            </p>
          )}
          <div className="tk-handover-cols">
            <div>
              <h3>{t('Afgerond')}</h3>
              <ul className="tk-bullets">
                {autoDone.map((x) => (
                  <li key={x}>{x}</li>
                ))}
                {(ticket.done ?? []).map((x, i) => (
                  <li key={`${x}-${i}`}>
                    {x}
                    {!closed && (
                      <button className="tk-link" onClick={() => patch({ done: (ticket.done ?? []).filter((_, j) => j !== i) })} aria-label={t('Verwijderen')}>
                        ×
                      </button>
                    )}
                  </li>
                ))}
                {autoDone.length === 0 && (ticket.done ?? []).length === 0 && <li className="tk-muted">—</li>}
              </ul>
              {!closed && (
                <form
                  className="tk-inline-add"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!doneText.trim()) return;
                    patch({ done: [...(ticket.done ?? []), doneText.trim()] });
                    setDoneText('');
                  }}
                >
                  <input value={doneText} onChange={(e) => setDoneText(e.target.value)} placeholder={t('+ Gedaan toevoegen')} />
                </form>
              )}
            </div>
            <div>
              <h3>{t('Wachten op')}</h3>
              <ul className="tk-bullets">
                {waiting.map((x) => (
                  <li key={x}>{x}</li>
                ))}
                {waiting.length === 0 && <li className="tk-muted">{t('Niets')}</li>}
              </ul>
            </div>
            <div>
              <h3>{t('Volgende stap')}</h3>
              <textarea
                rows={3}
                defaultValue={ticket.nextStep ?? ''}
                key={ticket.nextStep ?? ''}
                placeholder={t('Bijv. brief laten goedkeuren en versturen')}
                onBlur={(e) => e.target.value !== (ticket.nextStep ?? '') && patch({ nextStep: e.target.value })}
                disabled={closed}
              />
            </div>
          </div>
          {ticket.status === 'wachten' && (
            <div className="tk-followup">
              <label>
                {t('Controledatum')}
                <input type="date" value={ticket.followUpDate ?? ''} onChange={(e) => patch({ followUpDate: e.target.value }, `Nieuwe controledatum: ${e.target.value}`)} />
              </label>
              <label className="tk-followup-reply">
                {t('Reactie ontvangen')}
                <input value={reply} onChange={(e) => setReply(e.target.value)} placeholder={t('Bijv. regeling toegekend, 12 termijnen')} />
              </label>
              <button
                className="tk-btn primary"
                disabled={!reply.trim()}
                onClick={() => {
                  patch({ status: 'bezig', followUpDate: undefined, done: [...(ticket.done ?? []), `${t('Reactie ontvangen')}: ${reply.trim()}`] }, `Reactie ontvangen: ${ticket.subject}`);
                  setReply('');
                }}
              >
                {t('Verwerken')}
              </button>
            </div>
          )}
        </div>
      </details>

      {isOwner && (
        <div className="tk-actions tk-desk">
          <button className="tk-btn danger" onClick={remove}>
            {t('Ticket verwijderen')}
          </button>
        </div>
      )}

      <CloseTicket ticket={ticket} open={closing} onClose={() => setClosing(false)} />
    </div>
  );

  if (!shown) return page;
  return (
    <div className="tk-post-split tk-ticket-split">
      {page}
      <aside className="tk-post-side">
        <div className="tk-preview-bar">
          <strong>{shown.file.name}</strong>
          <span className="tk-actions">
            <PostFileLink item={shown} label={t('Downloaden')} />
            <button type="button" className="tk-btn" onClick={() => setShown(null)}>
              {t('Sluiten')}
            </button>
          </span>
        </div>
        <PostPreview item={shown} />
      </aside>
    </div>
  );
}
