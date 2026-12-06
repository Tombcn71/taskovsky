'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useWorkspace } from '../lib/store';
import type { Assessment, Attachment, ContractType, Doc, TemplateKind } from '../lib/types';
import { t } from '../lib/i18n';
import { EMPTY, FIELDS } from '../lib/assessment';
import { CONTRACT_FIELDS, contractCalc } from '@/lib/contracts';
import { eur, plan } from '@/lib/termijnen';
import { MAX_UPLOAD, readFile } from './forms';
import { useConfirm, useToast } from './feedback';
import CustomerPicker from './CustomerPicker';
import { closeBlock } from '../lib/time';
import { isoFromNl } from '../lib/urgency';
import { Done, Dots, formatDate } from './ui';
import DropZone from './DropZone';

const selectDefaults = (type: ContractType) =>
  Object.fromEntries(CONTRACT_FIELDS[type].filter((f) => f.type === 'select').map((f) => [f.key, f.options?.[0] ?? '']));

/**
 * Eén scherm voor brieven en contracten: links het origineel of het formulier, rechts het document.
 * Nieuw: pas na "Genereer" wordt het document opgeslagen.
 */
export default function DocEditor({ docId, kind: newKind = 'brief', projectId, ticketId: newTicketId }: { docId?: string; kind?: TemplateKind; projectId?: string; ticketId?: string }) {
  const { ws, space, me, update, uid, memberName, customerFor } = useWorkspace();
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const existing = docId ? ws.docs.find((d) => d.id === docId) : undefined;
  const kind: TemplateKind = existing?.kind ?? newKind;
  // vanuit een ticket: project, bijlage en uitgelezen gegevens overnemen
  const ticketId = existing?.ticketId ?? newTicketId;
  const ticket = ticketId ? ws.tickets.find((x) => x.id === ticketId) : undefined;
  const templates = ws.templates.filter((x) => (x.kind ?? 'brief') === kind);

  const [templateId, setTemplateId] = useState(existing?.templateId ?? templates[0]?.id ?? '');
  const [clientId, setClientId] = useState(existing?.clientId ?? projectId ?? ticket?.clientId ?? '');
  const [customerId, setCustomerId] = useState(existing?.customerId ?? ticket?.customerId ?? ws.clients.find((p) => p.id === (projectId ?? ticket?.clientId))?.customerId ?? '');
  const tpl = ws.templates.find((x) => x.id === templateId);
  const type: ContractType = tpl?.contractType ?? 'lening';
  const [fields, setFields] = useState<Record<string, string>>(existing?.fields ?? (kind === 'contract' ? selectDefaults(type) : {}));
  const [assessment, setAssessment] = useState<Assessment>({ ...EMPTY, ...(existing ? existing.assessment : ticket?.assessment) });
  const [attachment, setAttachment] = useState<Attachment | undefined>(existing ? existing.attachment : ticket?.attachment);
  const [extra, setExtra] = useState(existing?.extra ?? '');
  const [busy, setBusy] = useState<'' | 'lezen' | 'schrijven'>('');
  const [left, setLeft] = useState<'document' | 'gegevens'>((existing ? existing.attachment : ticket?.attachment) ? 'gegevens' : 'document');
  const [view, setView] = useState<'links' | 'rechts'>('links');
  const [printing, setPrinting] = useState(false);

  // origineel tonen (pdf of foto)
  const [docUrl, setDocUrl] = useState('');
  useEffect(() => {
    if (!attachment?.data) return setDocUrl('');
    const bytes = Uint8Array.from(atob(attachment.data), (c) => c.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type: attachment.mediaType }));
    setDocUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [attachment]);

  if (docId && !existing) return <p className="tk-empty">{t('Document niet gevonden.')}</p>;

  // aanvrager / partij: de klant van het project (klantkaart), anders de organisatie (space)
  const customer = customerFor({ customerId: customerId || undefined, clientId: clientId || undefined });
  const party = customer ? { ...customer, kind: customer.kind } : space;
  const isRegeling = kind === 'brief' && (tpl?.name ?? '').toLowerCase().includes('regeling');
  const regeling = plan(assessment.bedrag, assessment.termijnen, assessment.eerste_termijn);
  const calc = kind === 'contract' ? contractCalc(type, fields) : null;
  const empty = !assessment.aanslagnummer && !assessment.bedrag;

  const setDoc = (patch: Partial<Doc>, log?: string) =>
    existing && update((w) => ({ ...w, docs: (w.docs ?? []).map((d) => (d.id === existing.id ? { ...d, ...patch } : d)) }), log);

  function chooseTemplate(id: string) {
    setTemplateId(id);
    if (kind === 'contract') setFields(selectDefaults(ws.templates.find((x) => x.id === id)?.contractType ?? 'lening'));
  }

  async function recognize(att: Attachment | undefined = attachment): Promise<Assessment> {
    if (!att) return assessment;
    setBusy('lezen');
    try {
      const res = await fetch('/api/ai/extract', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mediaType: att.mediaType, data: att.data }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      const merged = { ...assessment, ...json.assessment };
      setAssessment(merged);
      // termijn uit de brief op het ticket zetten (als die nog leeg is)
      const due = isoFromNl(merged.uiterste_bezwaardatum) ?? isoFromNl(merged.uiterste_betaaldatum);
      if (ticket && !ticket.dueDate && due) update((w) => ({ ...w, tickets: w.tickets.map((x) => (x.id === ticket.id ? { ...x, dueDate: due } : x)) }), `Termijn uit de brief: ${due}`);
      setLeft('gegevens');
      return merged;
    } catch (e) {
      toast(e instanceof Error ? e.message : t('Er ging iets mis.'), 'error');
      return assessment;
    } finally {
      setBusy('');
    }
  }

  async function upload(file: File | undefined) {
    if (!file) return;
    if (file.size > MAX_UPLOAD) return toast(t('Bestand is groter dan 3 MB.'), 'error');
    const att = await readFile(file);
    setAttachment(att);
    await recognize(att);
  }

  async function generate() {
    if (!tpl || !space) return;
    try {
      let a = assessment;
      if (kind === 'brief' && empty && attachment) a = await recognize();
      setBusy('schrijven');
      const res = await fetch(kind === 'brief' ? '/api/ai/letter' : '/api/ai/contract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          kind === 'brief'
            ? { templateName: tpl.name, templateInstructions: tpl.instructions, client: party, assessment: a, extra, officeName: space?.name ?? ws.orgName, employeeName: me.name }
            : { templateName: tpl.name, templateInstructions: tpl.instructions, contractType: type, company: party, fields, officeName: space?.name ?? ws.orgName, employeeName: me.name },
        ),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      const base = { templateId, clientId: clientId || undefined, customerId: customer?.id, ticketId, fields, assessment: kind === 'brief' ? a : undefined, attachment, extra: extra || undefined, content: json.content, warnings: json.warnings ?? [] };
      if (existing) {
        setDoc({ ...base, status: 'concept', approvedBy: undefined }, `Document opnieuw gegenereerd: ${tpl.name}`);
      } else {
        const doc: Doc = { id: uid(), spaceId: space.id, kind, status: 'concept', createdAt: new Date().toISOString(), createdBy: me.id, ...base };
        update((w) => ({ ...w, docs: [doc, ...(w.docs ?? [])] }), `Document opgesteld: ${tpl.name}`);
        router.replace(`/app/documenten/${doc.id}`);
      }
      setView('rechts');
    } catch (e) {
      toast(e instanceof Error ? e.message : t('Er ging iets mis.'), 'error');
    } finally {
      setBusy('');
    }
  }

  async function remove() {
    if (!existing) return;
    if (!(await confirm({ title: t('Document verwijderen'), text: tpl?.name, danger: true }))) return;
    update((w) => ({ ...w, docs: (w.docs ?? []).filter((d) => d.id !== existing.id) }), `Document verwijderd: ${tpl?.name ?? ''}`);
    router.push('/app/documenten');
  }

  function print() {
    setPrinting(true);
    requestAnimationFrame(() => window.print());
  }

  return (
    <div className="tk-doc-editor">
      {ticket && (
        <p className="tk-doc-ticket">
          {t('Voor ticket')}: <Link href={`/app/tickets/${ticket.id}`}>{ticket.subject}</Link>
        </p>
      )}
      <section className="tk-card tk-doc-setup">
        <div className="tk-grid-2">
          <label>
            {t(kind === 'brief' ? 'Soort brief' : 'Soort contract')}
            <select value={templateId} onChange={(e) => chooseTemplate(e.target.value)}>
              {templates.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          <div className="tk-span-2">
            <CustomerPicker customerId={customerId} clientId={clientId} onChange={(v) => { setCustomerId(v.customerId ?? ''); setClientId(v.clientId); }} required={false} />
          </div>
        </div>
        <div className="tk-actions">
          <button className="tk-btn primary" onClick={generate} disabled={Boolean(busy) || !tpl || !space}>
            {busy === 'schrijven' && <Dots />}
            {t(busy === 'schrijven' ? 'Bezig met opstellen…' : existing ? 'Opnieuw genereren' : 'Genereer')}
          </button>
        </div>
      </section>

      <div className="tk-view-tabs">
        <button className={view === 'links' ? 'active' : ''} onClick={() => setView('links')}>
          {t(kind === 'brief' ? 'Origineel' : 'Formulier')}
        </button>
        <button className={view === 'rechts' ? 'active' : ''} onClick={() => setView('rechts')}>
          {t(kind === 'brief' ? 'Brief' : 'Contract')}
        </button>
      </div>

      <div className={`tk-compare show-${view === 'links' ? 'origineel' : 'brief'}`}>
        {/* links: origineel + gegevens (brief) of formulier (contract) */}
        <section className="tk-card tk-pane tk-pane-original">
          {kind === 'brief' ? (
            <>
              <header className="tk-pane-head">
                <div className="tk-switch">
                  <button className={left === 'document' ? 'active' : ''} onClick={() => setLeft('document')}>
                    {t('Document')}
                  </button>
                  <button className={left === 'gegevens' ? 'active' : ''} onClick={() => setLeft('gegevens')}>
                    {t('Gegevens')}
                  </button>
                </div>
                {attachment && <small>📄 {attachment.name}</small>}
              </header>
              {left === 'gegevens' ? (
                <div className="tk-fields">
                  {attachment && (
                    <div className={empty ? 'tk-recognize empty' : 'tk-recognize'}>
                      <span>{t(busy === 'lezen' ? 'De aanslag wordt gelezen…' : empty ? 'Nog niet uitgelezen. Laat de AI de gegevens uit het document halen.' : 'Klopt er iets niet? Pas het hieronder aan of lees opnieuw.')}</span>
                      <button className={empty ? 'tk-btn primary' : 'tk-btn'} onClick={() => recognize()} disabled={Boolean(busy)}>
                        {busy === 'lezen' && <Dots />}
                        {t(busy === 'lezen' ? 'Bezig met lezen…' : 'Gegevens herkennen')}
                      </button>
                    </div>
                  )}
                  {FIELDS.map((f) => (
                    <label key={f.key}>
                      {t(f.label)}
                      <input value={assessment[f.key] ?? ''} onChange={(e) => setAssessment({ ...assessment, [f.key]: e.target.value })} />
                    </label>
                  ))}
                  {isRegeling && (
                    <fieldset className="tk-plan">
                      <legend>{t('Betalingsregeling')}</legend>
                      <div className="tk-grid-2">
                        <label>
                          {t('Aantal termijnen')}
                          <input type="number" min={2} max={60} value={assessment.termijnen ?? ''} onChange={(e) => setAssessment({ ...assessment, termijnen: e.target.value })} />
                        </label>
                        <label>
                          {t('Datum eerste termijn')}
                          <input type="date" value={assessment.eerste_termijn ?? ''} onChange={(e) => setAssessment({ ...assessment, eerste_termijn: e.target.value })} />
                        </label>
                      </div>
                      {regeling ? (
                        <dl className="tk-plan-sum">
                          <dt>{t('Per termijn')}</dt>
                          <dd>
                            {eur(regeling.per)}
                            {regeling.last !== regeling.per && ` (${t('laatste')} ${eur(regeling.last)})`}
                          </dd>
                          <dt>{t('Eerste termijn')}</dt>
                          <dd>{regeling.eerste ?? '—'}</dd>
                          <dt>{t('Laatste termijn')}</dt>
                          <dd>{regeling.laatste ?? '—'}</dd>
                        </dl>
                      ) : (
                        <p className="tk-muted">{t('Vul het bedrag en het aantal termijnen in.')}</p>
                      )}
                    </fieldset>
                  )}
                  <label>
                    {t('Aanvulling (optioneel)')}
                    <input value={extra} onChange={(e) => setExtra(e.target.value)} placeholder={t('Bijv. 12 termijnen, reden: tijdelijk minder inkomen')} />
                  </label>
                </div>
              ) : attachment ? (
                docUrl &&
                (attachment.mediaType === 'application/pdf' ? (
                  <iframe className="tk-doc" src={docUrl} title={attachment.name} />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="tk-doc tk-doc-img" src={docUrl} alt={attachment.name} />
                ))
              ) : (
                <DropZone accept="application/pdf,image/png,image/jpeg,image/webp" onFiles={(f) => upload(f[0])}>
                  <label className="tk-drop">
                    {t('Upload de aanslag (pdf of foto), of sleep het bestand hierheen')}
                    <input type="file" accept="application/pdf,image/png,image/jpeg,image/webp" onChange={(e) => upload(e.target.files?.[0])} />
                  </label>
                </DropZone>
              )}
            </>
          ) : (
            <>
              <header className="tk-pane-head">
                <h2>{t('Formulier')}</h2>
              </header>
              <p className="tk-muted tk-card-sub">{customer ? t('Partij 1 is {name} (gegevens van de klantkaart).', { name: customer.name }) : t('Partij 1 is {name} (gegevens uit de space).', { name: space?.name ?? '' })}</p>
              <div className="tk-fields">
                {CONTRACT_FIELDS[type].map((f) => (
                  <label key={f.key}>
                    {t(f.label)}
                    {f.type === 'select' ? (
                      <select value={fields[f.key] ?? ''} onChange={(e) => setFields({ ...fields, [f.key]: e.target.value })}>
                        {f.options?.map((o) => (
                          <option key={o} value={o}>
                            {t(o)}
                          </option>
                        ))}
                      </select>
                    ) : f.type === 'textarea' ? (
                      <textarea rows={3} value={fields[f.key] ?? ''} placeholder={f.placeholder ? t(f.placeholder) : undefined} onChange={(e) => setFields({ ...fields, [f.key]: e.target.value })} />
                    ) : (
                      <input type={f.type ?? 'text'} value={fields[f.key] ?? ''} placeholder={f.placeholder ? t(f.placeholder) : undefined} onChange={(e) => setFields({ ...fields, [f.key]: e.target.value })} />
                    )}
                  </label>
                ))}
                {calc && calc.lines.length > 0 && (
                  <div className="tk-plan-sum tk-calc">
                    {calc.lines.map((l) => (
                      <span key={l}>{l.replace(/^[^:]+\(berekend\): /, '')}</span>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </section>

        {/* rechts: het document */}
        <section className="tk-card tk-pane">
          <header className="tk-pane-head">
            <h2>{t(kind === 'brief' ? 'Brief' : 'Contract')}</h2>
            {existing && (
              <small>
                {formatDate(existing.createdAt)} · {memberName(existing.createdBy)}
              </small>
            )}
          </header>
          {!existing ? (
            <p className="tk-empty">{t(kind === 'brief' ? 'Upload links de aanslag, controleer de gegevens en klik op Genereer.' : 'Vul links het formulier in en klik op Genereer.')}</p>
          ) : (
            <article className="tk-letter">
              <header>
                {existing.status === 'goedgekeurd' ? (
                  <Done>{t('Goedgekeurd door {name}', { name: memberName(existing.approvedBy ?? '') })}</Done>
                ) : (
                  <span className="tk-pill s-bezig">{t('Concept')}</span>
                )}
              </header>
              {kind === 'contract' && <p className="tk-note tk-disclaimer">{t('Dit is een concept. Laat een deskundige het contract nakijken voordat het wordt ondertekend.')}</p>}
              {existing.warnings && existing.warnings.length > 0 ? (
                <div className="tk-warning">
                  <strong>{t(kind === 'brief' ? '⚠ Controleer deze brief' : '⚠ Controleer dit contract')}</strong>
                  <ul>
                    {existing.warnings.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                existing.warnings && <p className="tk-check-ok">{t(kind === 'brief' ? '✓ Aanslagnummer en bedragen kloppen' : '✓ Bedragen kloppen met de afspraken')}</p>
              )}
              <textarea value={existing.content} readOnly={existing.status === 'goedgekeurd'} onChange={(e) => setDoc({ content: e.target.value })} rows={26} />
              <pre className={printing ? 'tk-print-sheet active' : 'tk-print-sheet'}>{existing.content}</pre>
              <div className="tk-actions">
                {existing.status === 'concept' ? (
                  <button className="tk-btn primary" onClick={() => setDoc({ status: 'goedgekeurd', approvedBy: me.id }, `Document goedgekeurd: ${tpl?.name ?? ''}`)}>
                    {t('Goedkeuren')}
                  </button>
                ) : (
                  <button className="tk-btn primary" onClick={print}>
                    {t('Afdrukken / PDF')}
                  </button>
                )}
                {ticket && existing.status === 'goedgekeurd' && ticket.status !== 'afgehandeld' && (
                  <button
                    className="tk-btn"
                    onClick={() => {
                      const block = closeBlock(ws, ticket.id);
                      if (block) return toast(t(block === 'running' ? 'Stop eerst de timer op dit ticket en sla de tijd op.' : 'Registreer tijd om dit ticket te sluiten.'), 'error');
                      update((w) => ({ ...w, tickets: w.tickets.map((x) => (x.id === ticket.id ? { ...x, status: 'afgehandeld' } : x)) }), `Ticket afgehandeld: ${ticket.subject}`);
                    }}
                  >
                    {t('Ticket afhandelen')}
                  </button>
                )}
                <button className="tk-btn danger" onClick={remove}>
                  {t('Verwijderen')}
                </button>
              </div>
            </article>
          )}
        </section>
      </div>
    </div>
  );
}
