'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useRef, useState, type DragEvent } from 'react';
import { useWorkspace } from '../../lib/store';
import type { FieldDef, Template } from '../../lib/types';
import { CUSTOMER_KEYS, fromCustomer, invalid, render, slug, tokensIn } from '../../lib/fields';
import { t } from '../../lib/i18n';
import { useToast } from '../../components/feedback';
import { Empty, Modal, PageHead } from '../../components/ui';

const TYPES: FieldDef['type'][] = ['tekst', 'datum', 'getal', 'bedrag'];
const SOURCES: FieldDef['source'][] = ['klant', 'formulier', 'bijlage'];
const SOURCE_LABEL = { klant: 'Klantkaart', formulier: 'Formulier', bijlage: 'Ticketbijlage (AI)' };

/** Sjabloonbibliotheek: aanmaken, bewerken, testen en opslaan (punt 10). */
export default function SjabloonBouwer() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { ws, update, uid } = useWorkspace();
  const toast = useToast();
  const existing = ws.templates.find((x) => x.id === id && x.kind === 'sjabloon');
  const [tpl, setTpl] = useState<Template>(existing ?? { id: uid(), kind: 'sjabloon', name: '', instructions: '', body: '', fields: [], version: 0 });
  const [tab, setTab] = useState<'bewerken' | 'testen'>('bewerken');
  const [editing, setEditing] = useState<FieldDef | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [testCustomer, setTestCustomer] = useState(ws.customers[0]?.id ?? '');
  const [testValues, setTestValues] = useState<Record<string, string>>({});
  const area = useRef<HTMLTextAreaElement>(null);
  if (id !== 'nieuw' && !existing) return <Empty>{t('Sjabloon niet gevonden.')}</Empty>;

  const fields = tpl.fields ?? [];
  const used = tokensIn(tpl.body ?? '');
  const unknown = used.filter((u) => !fields.some((f) => f.id === u));
  // gedeelde velden: uit andere sjablonen en de standaardvelden van de klantkaart
  const shared: FieldDef[] = [
    ...CUSTOMER_KEYS.map((k) => ({ id: `klant_${k.key}`, name: k.label, type: 'tekst' as const, source: 'klant' as const, key: k.key, required: false })),
    ...ws.templates.filter((x) => x.kind === 'sjabloon' && x.id !== tpl.id).flatMap((x) => x.fields ?? []),
  ].filter((f, i, all) => all.findIndex((y) => y.id === f.id) === i && !fields.some((y) => y.id === f.id));

  /** Veld bij de cursor invoegen (klik). Slepen naar de tekst doet de browser zelf. */
  function insert(fid: string) {
    const el = area.current;
    const token = `{{${fid}}}`;
    const body = tpl.body ?? '';
    const at = el ? el.selectionStart : body.length;
    setTpl({ ...tpl, body: body.slice(0, at) + token + body.slice(el ? el.selectionEnd : at) });
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(at + token.length, at + token.length);
    });
  }
  const drag = (fid: string) => (e: DragEvent) => e.dataTransfer.setData('text/plain', `{{${fid}}}`);

  function saveField(f: FieldDef) {
    if (!f.name.trim()) return toast(t('Geef het veld een naam.'), 'error');
    if (isNew && fields.some((x) => x.id === f.id)) return toast(t('Er is al een veld met deze id.'), 'error');
    setTpl({ ...tpl, fields: isNew ? [...fields, f] : fields.map((x) => (x.id === f.id ? f : x)) });
    setEditing(null);
  }

  function save() {
    if (!tpl.name.trim()) return toast(t('Geef het sjabloon een naam.'), 'error');
    if (unknown.length) return toast(t('De tekst bevat velden die niet bestaan: {list}', { list: unknown.join(', ') }), 'error');
    const next = { ...tpl, version: (tpl.version ?? 0) + 1 };
    const exists = ws.templates.some((x) => x.id === tpl.id);
    update((w) => ({ ...w, templates: exists ? w.templates.map((x) => (x.id === tpl.id ? next : x)) : [...w.templates, next] }), `Sjabloon opgeslagen: ${next.name}`);
    setTpl(next);
    if (id === 'nieuw') router.replace(`/app/sjabloon/${next.id}`);
  }

  // testen: klantkaart + ingevulde formuliervelden
  const customer = ws.customers.find((c) => c.id === testCustomer);
  const values = Object.fromEntries(fields.map((f) => [f.id, f.source === 'klant' ? fromCustomer(f.key, customer) : testValues[f.id] ?? '']));
  const problems = fields.map((f) => [f, invalid(f, values[f.id])] as const).filter(([, p]) => p);

  return (
    <>
      <Link href="/app/documenten?tab=sjablonen" className="tk-back">
        {t('← Sjablonen')}
      </Link>
      <PageHead
        title={tpl.name || t('Nieuw sjabloon')}
        sub={tpl.version ? t('Versie {n}', { n: tpl.version }) : t('Nog niet opgeslagen')}
        action={
          <button className="tk-btn primary" onClick={save}>
            {t('Opslaan')}
          </button>
        }
      />
      <div className="tk-tabs">
        <button className={tab === 'bewerken' ? 'active' : ''} onClick={() => setTab('bewerken')}>
          {t('Bewerken')}
        </button>
        <button className={tab === 'testen' ? 'active' : ''} onClick={() => setTab('testen')}>
          {t('Testen')}
        </button>
      </div>

      {tab === 'bewerken' ? (
        <div className="tk-builder">
          <section className="tk-card">
            <label className="tk-field-label">
              {t('Naam sjabloon')}
              <input value={tpl.name} onChange={(e) => setTpl({ ...tpl, name: e.target.value })} placeholder={t('Bijv. Reactie op brief Belastingdienst')} />
            </label>
            <label className="tk-field-label">
              {t('Vaste tekst')}
              <textarea ref={area} className="tk-body" rows={22} value={tpl.body ?? ''} onChange={(e) => setTpl({ ...tpl, body: e.target.value })} placeholder={t('Typ de tekst en sleep velden naar de juiste plek, of klik op een veld om het bij de cursor in te voegen.')} />
            </label>
            {unknown.length > 0 && <p className="tk-warning">{t('Onbekende velden in de tekst: {list}', { list: unknown.map((u) => `{{${u}}}`).join(', ') })}</p>}
          </section>
          <aside className="tk-card tk-field-panel">
            <header className="tk-pane-head">
              <h2>{t('Velden')}</h2>
              <button
                className="tk-btn"
                onClick={() => {
                  setIsNew(true);
                  setEditing({ id: '', name: '', type: 'tekst', source: 'formulier', required: true });
                }}
              >
                {t('+ Eigen veld')}
              </button>
            </header>
            <p className="tk-muted tk-card-sub">{t('Sleep een veld naar de tekst of klik erop.')}</p>
            <ul className="tk-field-list">
              {fields.map((f) => (
                <li key={f.id} draggable onDragStart={drag(f.id)} className={used.includes(f.id) ? '' : 'unused'}>
                  <button className="tk-field-chip" onClick={() => insert(f.id)} title={t('Invoegen bij de cursor')}>
                    <strong>{f.name}</strong>
                    <small>
                      {`{{${f.id}}}`} · {t(f.type)} · {t(SOURCE_LABEL[f.source])}
                      {f.required ? ` · ${t('verplicht')}` : ''}
                    </small>
                  </button>
                  <div className="tk-actions">
                    <button
                      className="tk-link"
                      onClick={() => {
                        setIsNew(false);
                        setEditing(f);
                      }}
                    >
                      {t('Bewerken')}
                    </button>
                    <button className="tk-link danger" onClick={() => setTpl({ ...tpl, fields: fields.filter((x) => x.id !== f.id) })} aria-label={t('Verwijderen')}>
                      ×
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            {shared.length > 0 && (
              <label className="tk-field-label">
                {t('Gedeeld veld toevoegen')}
                <select value="" onChange={(e) => e.target.value && setTpl({ ...tpl, fields: [...fields, shared.find((f) => f.id === e.target.value)!] })}>
                  <option value="">{t('— Kies —')}</option>
                  {shared.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({t(SOURCE_LABEL[f.source])})
                    </option>
                  ))}
                </select>
              </label>
            )}
          </aside>
        </div>
      ) : (
        <div className="tk-compare">
          <section className="tk-card tk-pane">
            <h2>{t('Testgegevens')}</h2>
            <div className="tk-fields">
              <label>
                {t('Klant')}
                <select value={testCustomer} onChange={(e) => setTestCustomer(e.target.value)}>
                  <option value="">—</option>
                  {ws.customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              {fields
                .filter((f) => f.source !== 'klant')
                .map((f) => (
                  <label key={f.id}>
                    {f.name}
                    {f.required && ' *'}
                    <input
                      type={f.type === 'datum' ? 'date' : 'text'}
                      value={testValues[f.id] ?? ''}
                      onChange={(e) => setTestValues({ ...testValues, [f.id]: e.target.value })}
                      className={invalid(f, testValues[f.id] ?? '') ? 'tk-invalid' : ''}
                    />
                  </label>
                ))}
              {problems.length > 0 && (
                <div className="tk-warning">
                  <strong>{t('Nog niet compleet')}</strong>
                  <ul>
                    {problems.map(([f, p]) => (
                      <li key={f.id}>
                        {f.name}: {t(p)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </section>
          <section className="tk-card tk-pane">
            <h2>{t('Voorvertoning')}</h2>
            <pre className="tk-doc-preview">{render(tpl.body ?? '', fields, values)}</pre>
          </section>
        </div>
      )}

      <Modal open={Boolean(editing)} title={t(isNew ? 'Nieuw veld' : 'Veld bewerken')} onClose={() => setEditing(null)}>
        {editing && (
          <div className="tk-form">
            <div className="tk-grid-2">
              <label>
                {t('Naam')}
                <input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value, id: isNew ? slug(e.target.value) : editing.id })} autoFocus />
              </label>
              <label>
                {t('Id (vast)')}
                <input value={editing.id} onChange={(e) => isNew && setEditing({ ...editing, id: slug(e.target.value) })} disabled={!isNew} />
              </label>
              <label>
                {t('Type')}
                <select value={editing.type} onChange={(e) => setEditing({ ...editing, type: e.target.value as FieldDef['type'] })}>
                  {TYPES.map((x) => (
                    <option key={x} value={x}>
                      {t(x)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {t('Bron')}
                <select value={editing.source} onChange={(e) => setEditing({ ...editing, source: e.target.value as FieldDef['source'] })}>
                  {SOURCES.map((x) => (
                    <option key={x} value={x}>
                      {t(SOURCE_LABEL[x])}
                    </option>
                  ))}
                </select>
              </label>
              {editing.source === 'klant' && (
                <label className="tk-span-2">
                  {t('Veld van de klantkaart')}
                  <select value={editing.key ?? ''} onChange={(e) => setEditing({ ...editing, key: e.target.value })}>
                    <option value="">—</option>
                    {CUSTOMER_KEYS.map((k) => (
                      <option key={k.key} value={k.key}>
                        {t(k.label)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {editing.source === 'bijlage' && (
                <label className="tk-span-2">
                  {t('AI-instructie: wat moet de AI zoeken?')}
                  <input value={editing.instruction ?? ''} onChange={(e) => setEditing({ ...editing, instruction: e.target.value })} placeholder={t("Bijv. de waarde naast 'Kenmerk'")} />
                </label>
              )}
            </div>
            <label className="tk-check">
              <input type="checkbox" checked={editing.required} onChange={(e) => setEditing({ ...editing, required: e.target.checked })} />
              <span>{t('Verplicht')}</span>
            </label>
            {editing.type === 'tekst' && <p className="tk-note">{t('Referenties zoals Kenmerk en KvK-nummer zijn tekst, zodat voorloopnullen blijven staan.')}</p>}
            <button className="tk-btn primary" onClick={() => saveField(editing)}>
              {t('Opslaan')}
            </button>
          </div>
        )}
      </Modal>
    </>
  );
}
