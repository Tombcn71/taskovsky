'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { useWorkspace } from '../lib/store';
import type { ContractType, CustomerLang, Template, TemplateKind } from '../lib/types';
import { CUSTOMER_LANGS } from '../lib/customers';
import { TICKET_TYPES } from '../lib/tickets';
import { Modal } from './ui';
import { t as tr } from '../lib/i18n';
import { useConfirm } from './feedback';

/** Sjablonen beheren (tabblad binnen Documenten). */
export default function TemplatesManager() {
  const { ws, update, uid } = useWorkspace();
  const confirm = useConfirm();
  const [editing, setEditing] = useState<Template | null>(null);
  const [kind, setKind] = useState<TemplateKind>('brief');
  const [msgLang, setMsgLang] = useState<CustomerLang>('nl');
  const list = ws.templates.filter((t) => (t.kind ?? 'brief') === kind);

  function save(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    const exists = ws.templates.some((t) => t.id === editing.id);
    update(
      (w) => ({ ...w, templates: exists ? w.templates.map((t) => (t.id === editing.id ? editing : t)) : [...w.templates, editing] }),
      `Sjabloon opgeslagen: ${editing.name}`,
    );
    setEditing(null);
  }

  async function remove(t: Template) {
    if (!(await confirm({ title: tr('Sjabloon verwijderen'), text: tr('Sjabloon "{name}" verwijderen?', { name: t.name }), danger: true }))) return;
    update((w) => ({ ...w, templates: w.templates.filter((x) => x.id !== t.id) }), `Sjabloon verwijderd: ${t.name}`);
  }

  return (
    <>
      <div className="tk-subhead">
        <p className="tk-muted">
          {tr(kind === 'brief' ? 'Instructies voor de AI per soort brief. Schrijf hier hoe jullie kantoor deze brief opstelt.' : kind === 'contract' ? 'Instructies voor de AI per soort contract.' : kind === 'bericht' ? 'Berichten aan klanten, per taal. Ze worden voorgesteld bij het sluiten van een ticket.' : 'Vaste tekst met velden uit de klantkaart, een formulier of een scan.')}
        </p>
        {kind === 'sjabloon' ? (
          <Link className="tk-btn primary" href="/app/sjabloon/nieuw">
            {tr('+ Sjabloon')}
          </Link>
        ) : (
          <button className="tk-btn primary" onClick={() => setEditing({ id: uid(), name: '', instructions: '', kind, contractType: kind === 'contract' ? 'lening' : undefined })}>
            {tr('+ Sjabloon')}
          </button>
        )}
      </div>
      <div className="tk-switch tk-kind-switch">
        <button className={kind === 'brief' ? 'active' : ''} onClick={() => setKind('brief')}>
          {tr('Brieven')}
        </button>
        <button className={kind === 'contract' ? 'active' : ''} onClick={() => setKind('contract')}>
          {tr('Contracten')}
        </button>
        <button className={kind === 'bericht' ? 'active' : ''} onClick={() => setKind('bericht')}>
          {tr('Berichten')}
        </button>
        <button className={kind === 'sjabloon' ? 'active' : ''} onClick={() => setKind('sjabloon')}>
          {tr('Met velden')}
        </button>
      </div>
      <div className="tk-cards">
        {list.map((t) => (
          <article key={t.id} className="tk-card">
            <h3>{t.name}</h3>
            {t.kind === 'sjabloon' && (
              <p className="tk-muted">
                {tr('{n} velden', { n: t.fields?.length ?? 0 })} · v{t.version ?? 1}
              </p>
            )}
            <p className="tk-muted tk-clamp">{t.kind === 'sjabloon' ? t.body : t.kind === 'bericht' ? t.texts?.nl ?? Object.values(t.texts ?? {})[0] ?? '' : t.instructions}</p>
            {t.kind === 'bericht' && (
              <p className="tk-langs">
                {CUSTOMER_LANGS.map((l) => (
                  <span key={l.code} className={t.texts?.[l.code] ? 'on' : ''} title={tr(l.label)}>
                    {l.code.toUpperCase()}
                  </span>
                ))}
              </p>
            )}
            <div className="tk-actions">
              {t.kind === 'sjabloon' ? (
                <Link className="tk-btn" href={`/app/sjabloon/${t.id}`}>
                  {tr('Bewerken')}
                </Link>
              ) : (
                <button className="tk-btn" onClick={() => setEditing(t)}>
                  {tr('Bewerken')}
                </button>
              )}
              <button className="tk-btn danger" onClick={() => remove(t)}>
                {tr('Verwijderen')}
              </button>
            </div>
          </article>
        ))}
      </div>

      <Modal open={Boolean(editing)} title={tr('Sjabloon')} onClose={() => setEditing(null)}>
        {editing && (
          <form className="tk-form" onSubmit={save}>
            <label>
              {tr('Naam')}
              <input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} required />
            </label>
            {editing.kind === 'contract' && (
              <label>
                {tr('Soort contract')}
                <select value={editing.contractType ?? 'lening'} onChange={(e) => setEditing({ ...editing, contractType: e.target.value as ContractType })}>
                  <option value="partner">{tr('Meewerkende-partnerovereenkomst')}</option>
                  <option value="rc">{tr('Rekening-courantovereenkomst')}</option>
                  <option value="lening">{tr('Leningovereenkomst')}</option>
                </select>
              </label>
            )}
            {editing.kind === 'bericht' ? (
              <>
                <div className="tk-grid-2">
                  <label>
                    {tr('Voorstellen bij')}
                    <select value={editing.ticketType ?? ''} onChange={(e) => setEditing({ ...editing, ticketType: e.target.value || undefined })}>
                      <option value="">{tr('Alle soorten tickets')}</option>
                      {TICKET_TYPES.map((x) => (
                        <option key={x.id} value={x.id}>
                          {tr(x.name)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {tr('Taal')}
                    <select value={msgLang} onChange={(e) => setMsgLang(e.target.value as CustomerLang)}>
                      {CUSTOMER_LANGS.map((l) => (
                        <option key={l.code} value={l.code}>
                          {tr(l.label)}
                          {editing.texts?.[l.code] ? ' ✓' : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <label>
                  {tr('Tekst')} ({msgLang.toUpperCase()})
                  <textarea rows={9} value={editing.texts?.[msgLang] ?? ''} onChange={(e) => setEditing({ ...editing, texts: { ...editing.texts, [msgLang]: e.target.value } })} />
                </label>
                <p className="tk-note">{tr('Velden: [klantnaam], [verzenddatum], [controledatum]. Laat een taal leeg als er (nog) geen vertaling is; dat zie je dan vóór verzending.')}</p>
              </>
            ) : (
              <label>
                {tr('Instructies voor de AI')}
                <textarea rows={8} value={editing.instructions} onChange={(e) => setEditing({ ...editing, instructions: e.target.value })} required />
              </label>
            )}
            <button className="tk-btn primary">{tr('Opslaan')}</button>
          </form>
        )}
      </Modal>
    </>
  );
}
