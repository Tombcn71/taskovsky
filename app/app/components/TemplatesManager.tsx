'use client';

import { useState, type FormEvent } from 'react';
import { useWorkspace } from '../lib/store';
import type { ContractType, Template, TemplateKind } from '../lib/types';
import { Modal } from './ui';
import { t as tr } from '../lib/i18n';
import { useConfirm } from './feedback';

/** Sjablonen beheren (tabblad binnen Documenten). */
export default function TemplatesManager() {
  const { ws, update, uid } = useWorkspace();
  const confirm = useConfirm();
  const [editing, setEditing] = useState<Template | null>(null);
  const [kind, setKind] = useState<TemplateKind>('brief');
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
          {tr(kind === 'brief' ? 'Instructies voor de AI per soort brief. Schrijf hier hoe jullie kantoor deze brief opstelt.' : 'Instructies voor de AI per soort contract.')}
        </p>
        <button className="tk-btn primary" onClick={() => setEditing({ id: uid(), name: '', instructions: '', kind, contractType: kind === 'contract' ? 'lening' : undefined })}>
          {tr('+ Sjabloon')}
        </button>
      </div>
      <div className="tk-switch tk-kind-switch">
        <button className={kind === 'brief' ? 'active' : ''} onClick={() => setKind('brief')}>
          {tr('Brieven')}
        </button>
        <button className={kind === 'contract' ? 'active' : ''} onClick={() => setKind('contract')}>
          {tr('Contracten')}
        </button>
      </div>
      <div className="tk-cards">
        {list.map((t) => (
          <article key={t.id} className="tk-card">
            <h3>{t.name}</h3>
            <p className="tk-muted tk-clamp">{t.instructions}</p>
            <div className="tk-actions">
              <button className="tk-btn" onClick={() => setEditing(t)}>
                {tr('Bewerken')}
              </button>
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
            <label>
              {tr('Instructies voor de AI')}
              <textarea rows={8} value={editing.instructions} onChange={(e) => setEditing({ ...editing, instructions: e.target.value })} required />
            </label>
            <button className="tk-btn primary">{tr('Opslaan')}</button>
          </form>
        )}
      </Modal>
    </>
  );
}
