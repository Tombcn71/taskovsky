'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useWorkspace } from '../lib/store';
import type { Attachment, Doc, FieldFind } from '../lib/types';
import { TOKEN, display, fromCustomer, invalid } from '../lib/fields';
import { downloadWord } from '../lib/word';
import { t } from '../lib/i18n';
import { MAX_UPLOAD, readFile } from './forms';
import { useConfirm, useToast } from './feedback';
import CustomerPicker from './CustomerPicker';
import { Done, Dots } from './ui';
import DropZone from './DropZone';

/** Document maken uit een sjabloon met velden (punt 10). */
export default function FieldDocEditor({ docId, projectId, ticketId: newTicketId }: { docId?: string; projectId?: string; ticketId?: string }) {
  const { ws, space, me, update, uid, customerFor, memberName } = useWorkspace();
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const existing = docId ? ws.docs.find((d) => d.id === docId) : undefined;
  const ticketId = existing?.ticketId ?? newTicketId;
  const ticket = ticketId ? ws.tickets.find((x) => x.id === ticketId) : undefined;
  const templates = ws.templates.filter((x) => x.kind === 'sjabloon');

  const [templateId, setTemplateId] = useState(existing?.templateId ?? templates[0]?.id ?? '');
  const [clientId, setClientId] = useState(existing?.clientId ?? projectId ?? ticket?.clientId ?? '');
  const [customerId, setCustomerId] = useState(existing?.customerId ?? ticket?.customerId ?? ws.clients.find((p) => p.id === (projectId ?? ticket?.clientId))?.customerId ?? '');
  const tpl = ws.templates.find((x) => x.id === templateId);
  const fields = tpl?.fields ?? [];
  const customer = customerFor({ customerId: customerId || undefined, clientId: clientId || undefined });

  // bronnen voor velden uit een bijlage: bijlage en checklist van het ticket, of zelf uploaden
  const sources: Attachment[] = [...(ticket?.attachment ? [ticket.attachment] : []), ...(ticket?.checklist ?? []).flatMap((c) => (c.file ? [c.file] : []))];
  const [source, setSource] = useState<Attachment | undefined>(existing?.attachment ?? sources[0]);
  const [manual, setManual] = useState<Record<string, string>>(existing?.fields ?? {});
  const [finds, setFinds] = useState<Record<string, FieldFind>>(existing?.finds ?? {});
  const [busy, setBusy] = useState(false);
  if (docId && !existing) return <p className="tk-empty">{t('Document niet gevonden.')}</p>;
  if (templates.length === 0)
    return (
      <p className="tk-empty">
        {t('Nog geen sjablonen met velden.')} <Link href="/app/sjabloon/nieuw">{t('+ Sjabloon')}</Link>
      </p>
    );

  // waarde per veld: handmatig gaat voor; anders klantkaart of AI-voorstel
  const value = (id: string) => {
    if (manual[id] !== undefined) return manual[id];
    const f = fields.find((x) => x.id === id);
    if (f?.source === 'klant') return fromCustomer(f.key, customer);
    if (f?.source === 'bijlage') return finds[id]?.value ?? '';
    return '';
  };
  const values = Object.fromEntries(fields.map((f) => [f.id, value(f.id)]));
  const problems = fields.map((f) => [f, invalid(f, values[f.id])] as const).filter(([, p]) => p);
  const unconfirmed = fields.filter((f) => f.source === 'bijlage' && finds[f.id]?.value && !finds[f.id]?.confirmed && manual[f.id] === undefined);
  const ready = problems.length === 0;
  const text = (tpl?.body ?? '').replace(TOKEN, (_m, id: string) => display(fields.find((f) => f.id === id), values[id]) || `[${fields.find((f) => f.id === id)?.name ?? id}]`);

  async function read() {
    if (!source) return toast(t('Kies of upload eerst een scan.'), 'error');
    const q = fields.filter((f) => f.source === 'bijlage');
    if (!q.length) return toast(t('Dit sjabloon heeft geen velden uit een bijlage.'), 'error');
    setBusy(true);
    try {
      const res = await fetch('/api/ai/fields', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mediaType: source.mediaType, data: source.data, fields: q.map((f) => ({ id: f.id, name: f.name, type: f.type, instruction: f.instruction })) }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      const next: Record<string, FieldFind> = { ...finds };
      for (const r of json.fields as { id: string; value: string; page: number; snippet: string }[]) next[r.id] = { value: r.value, page: r.page || undefined, snippet: r.snippet || undefined };
      setFinds(next);
      const empty = q.filter((f) => !next[f.id]?.value).length;
      toast(empty ? t('Uitgelezen. {n} veld(en) niet gevonden: vul die zelf in.', { n: empty }) : t('Uitgelezen. Controleer en bevestig de waarden.'), empty ? 'info' : 'success');
    } catch (e) {
      toast(e instanceof Error ? e.message : t('Er ging iets mis.'), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function upload(f: File | undefined) {
    if (!f) return;
    if (f.size > MAX_UPLOAD) return toast(t('Bestand is groter dan 3 MB.'), 'error');
    setSource(await readFile(f));
  }

  function save(approve = false) {
    if (!tpl || !space) return;
    if (approve && !ready) return toast(t('Herstel eerst de gemarkeerde velden.'), 'error');
    // alle waarden vastleggen (ook die van de klantkaart en de AI), zodat het concept compleet blijft
    const base = { templateId, clientId: clientId || undefined, customerId: customer?.id, ticketId, fields: values, finds, attachment: source, content: text, templateVersion: tpl.version };
    if (existing) {
      update((w) => ({ ...w, docs: w.docs.map((d) => (d.id === existing.id ? { ...d, ...base, ...(approve ? { status: 'goedgekeurd', approvedBy: me.id } : {}) } : d)) }), approve ? `Document goedgekeurd: ${tpl.name}` : undefined);
      if (!approve) toast(t('Concept opgeslagen'));
    } else {
      const doc: Doc = { id: uid(), spaceId: space.id, kind: 'sjabloon', status: approve ? 'goedgekeurd' : 'concept', createdAt: new Date().toISOString(), createdBy: me.id, ...(approve ? { approvedBy: me.id } : {}), ...base };
      update((w) => ({ ...w, docs: [doc, ...w.docs] }), `Document opgesteld: ${tpl.name}`);
      router.replace(`/app/documenten/${doc.id}`);
    }
  }

  async function remove() {
    if (!existing || !(await confirm({ title: t('Document verwijderen'), text: tpl?.name, danger: true }))) return;
    update((w) => ({ ...w, docs: w.docs.filter((d) => d.id !== existing.id) }), `Document verwijderd: ${tpl?.name ?? ''}`);
    router.push('/app/documenten');
  }

  const approved = existing?.status === 'goedgekeurd';
  const fileName = `${tpl?.name ?? 'Document'}${customer ? ` – ${customer.name}` : ''}`;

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
            {t('Sjabloon')}
            <select value={templateId} onChange={(e) => setTemplateId(e.target.value)} disabled={approved}>
              {templates.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name} (v{x.version ?? 1})
                </option>
              ))}
            </select>
          </label>
          <div className="tk-span-2">
            <CustomerPicker customerId={customerId} clientId={clientId} onChange={(v) => { setCustomerId(v.customerId ?? ''); setClientId(v.clientId); }} required={false} />
          </div>
        </div>
        <div className="tk-actions">
          {!approved && (
            <>
              <button className="tk-btn" onClick={() => save(false)}>
                {t('Concept opslaan')}
              </button>
              <button className="tk-btn primary" onClick={() => save(true)} disabled={!ready} title={ready ? '' : t('Herstel eerst de gemarkeerde velden.')}>
                {t('Definitief maken')}
              </button>
            </>
          )}
          <button className="tk-btn" onClick={() => downloadWord(fileName, text)} disabled={!ready}>
            {t('Download Word')}
          </button>
          {existing && (
            <button className="tk-btn danger" onClick={remove}>
              {t('Verwijderen')}
            </button>
          )}
        </div>
      </section>

      <div className="tk-compare">
        <section className="tk-card tk-pane">
          <h2>{t('Velden')}</h2>
          {customer ? <p className="tk-muted tk-card-sub">{t('Klantkaart: {name}', { name: customer.name })}</p> : <p className="tk-muted tk-card-sub">{t('Kies een klant om velden van de klantkaart te vullen.')}</p>}

          {fields.some((f) => f.source === 'bijlage') && !approved && (
            <div className="tk-recognize empty">
              <span>
                {source ? `📄 ${source.name}` : t('Nog geen scan gekozen')}
                {sources.length > 1 && (
                  <select value={source?.name ?? ''} onChange={(e) => setSource(sources.find((s) => s.name === e.target.value))}>
                    {sources.map((s) => (
                      <option key={s.name} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                )}
              </span>
              <span className="tk-actions">
                <DropZone accept="application/pdf,image/*" onFiles={(f) => upload(f[0])}>
                  <label className="tk-btn">
                    {t('Scan uploaden')}
                    <input type="file" accept="application/pdf,image/*" hidden onChange={(e) => upload(e.target.files?.[0])} />
                  </label>
                </DropZone>
                <button className="tk-btn primary" onClick={read} disabled={busy || !source}>
                  {busy && <Dots />}
                  {t(busy ? 'Bezig met lezen…' : 'Uitlezen met AI')}
                </button>
              </span>
            </div>
          )}

          <div className="tk-fields">
            {fields.map((f) => {
              const p = invalid(f, values[f.id]);
              const find = finds[f.id];
              return (
                <div key={f.id} className={p ? 'tk-fieldrow bad' : 'tk-fieldrow'}>
                  <label>
                    {f.name}
                    {f.required && ' *'} <small className="tk-muted">({t(f.source === 'klant' ? 'klantkaart' : f.source === 'bijlage' ? 'scan' : 'formulier')})</small>
                    <input
                      type={f.type === 'datum' && f.source === 'formulier' ? 'date' : 'text'}
                      value={values[f.id] ?? ''}
                      onChange={(e) => setManual({ ...manual, [f.id]: e.target.value })}
                      disabled={approved}
                      className={p ? 'tk-invalid' : ''}
                    />
                  </label>
                  {f.source === 'bijlage' && find?.value && manual[f.id] === undefined && (
                    <p className="tk-find">
                      {t('Voorstel van de AI')}
                      {find.page ? ` · ${t('pagina {n}', { n: find.page })}` : ''}
                      {find.snippet && <q>{find.snippet}</q>}
                      {!find.confirmed && !approved && (
                        <button className="tk-link" onClick={() => setFinds({ ...finds, [f.id]: { ...find, confirmed: true } })}>
                          ✓ {t('Bevestigen')}
                        </button>
                      )}
                      {find.confirmed && <span className="tk-check-ok">✓ {t('bevestigd')}</span>}
                    </p>
                  )}
                  {f.source === 'bijlage' && find && !find.value && <p className="tk-find warn">{t('Niet gevonden of onleesbaar: vul het zelf in.')}</p>}
                  {p && <small className="tk-error-text">{t(p)}</small>}
                </div>
              );
            })}
          </div>
          {unconfirmed.length > 0 && <p className="tk-note">{t('{n} voorstel(len) van de AI nog niet bevestigd.', { n: unconfirmed.length })}</p>}
        </section>

        <section className="tk-card tk-pane">
          <header className="tk-pane-head">
            <h2>{t('Voorvertoning')}</h2>
            {approved ? <Done>{t('Goedgekeurd door {name}', { name: memberName(existing?.approvedBy ?? '') })}</Done> : !ready && <span className="tk-pill s-open">{t('{n} veld(en) te herstellen', { n: problems.length })}</span>}
          </header>
          <pre className="tk-doc-preview">
            {(tpl?.body ?? '').split(TOKEN).map((part, i) => {
              if (i % 2 === 0) return part;
              const f = fields.find((x) => x.id === part);
              const v = values[part];
              const bad = f ? invalid(f, v) : 'onbekend';
              return (
                <mark key={i} className={bad ? 'tk-mark bad' : 'tk-mark'}>
                  {display(f, v) || `[${f?.name ?? part}]`}
                </mark>
              );
            })}
          </pre>
          {existing && <p className="tk-note">{t('Gemaakt met sjabloonversie {n}.', { n: existing.templateVersion ?? '—' })}</p>}
        </section>
      </div>
    </div>
  );
}
