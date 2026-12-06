'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { useWorkspace } from '../../lib/store';
import { ticketAddress } from '../../lib/seed';
import { removeSpace } from '../../lib/spaces';
import type { Space } from '../../lib/types';
import { t } from '../../lib/i18n';
import { Empty, PageHead } from '../../components/ui';
import { readFile } from '../../components/forms';
import DropZone from '../../components/DropZone';
import { useConfirm, useToast } from '../../components/feedback';

const FIELDS: { key: keyof Space; label: string; wide?: boolean }[] = [
  { key: 'name', label: 'Bedrijfsnaam' },
  { key: 'contact', label: 'Contactpersoon' },
  { key: 'kvk', label: 'KvK-nummer' },
  { key: 'btw', label: 'Btw-nummer' },
  { key: 'address', label: 'Adres', wide: true },
  { key: 'postcode', label: 'Postcode' },
  { key: 'city', label: 'Plaats' },
  { key: 'email', label: 'E-mail' },
  { key: 'phone', label: 'Telefoon' },
];

export default function SpaceSettings() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { ws, isOwner, update } = useWorkspace();
  const toast = useToast();
  const confirm = useConfirm();
  const found = ws.spaces.find((s) => s.id === id);
  const [form, setForm] = useState<Space | undefined>(found);

  if (!found || !form || !isOwner) return <Empty>{t('Space niet gevonden.')}</Empty>;
  const space = form;
  const address = ticketAddress(found.name);

  function save(e: FormEvent) {
    e.preventDefault();
    update((w) => ({ ...w, spaces: w.spaces.map((s) => (s.id === id ? space : s)) }), `Space bijgewerkt: ${space.name}`);
  }

  async function upload(kind: 'logo' | 'terms', f: File | undefined) {
    if (!f) return;
    const max = kind === 'logo' ? 1024 * 1024 : 3 * 1024 * 1024;
    if (f.size > max) return toast(t(kind === 'logo' ? 'Het logo mag maximaal 1 MB zijn.' : 'Bestand is groter dan 3 MB.'), 'error');
    const file = await readFile(f);
    update((w) => ({ ...w, spaces: w.spaces.map((x) => (x.id === id ? { ...x, [kind]: file } : x)) }), kind === 'logo' ? 'Logo opgeslagen' : 'Algemene voorwaarden opgeslagen');
    setForm({ ...space, [kind]: file });
  }

  function toggleMember(memberId: string) {
    const memberIds = space.memberIds.includes(memberId) ? space.memberIds.filter((m) => m !== memberId) : [...space.memberIds, memberId];
    setForm({ ...space, memberIds });
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(address);
      toast(t('Gekopieerd'));
    } catch {
      toast(t('Kopiëren lukte niet.'), 'error');
    }
  }

  async function remove() {
    if (ws.spaces.length <= 1) return toast(t('Je hebt minimaal één space nodig.'), 'error');
    if (!(await confirm({ title: t('Space verwijderen'), text: t('{name} en alles erin verwijderen (projecten, taken, tickets, klanten, documenten en post)? Dit kan niet ongedaan worden gemaakt. Wil je het alleen verbergen? Zet de space dan op inactief.', { name: found!.name }), danger: true }))) return;
    update((w) => removeSpace(w, id), `Space verwijderd: ${found!.name}`);
    router.push('/app/spaces');
  }

  return (
    <>
      <Link href="/app/spaces" className="tk-back">
        {t('← Spaces')}
      </Link>
      <PageHead title={found.name} sub={t('Instellingen')} />

      <form className="tk-settings" onSubmit={save}>
        <section className="tk-card">
          <h2>{t('Bedrijfsgegevens')}</h2>
          <p className="tk-muted tk-card-sub">{t('Deze gegevens komen op de brieven.')}</p>
          <div className="tk-form">
          <div className="tk-grid-2">
            {FIELDS.map((f) => (
              <label key={f.key} className={f.wide ? 'tk-span-2' : undefined}>
                {t(f.label)}
                <input
                  value={String(space[f.key] ?? '')}
                  onChange={(e) => setForm({ ...space, [f.key]: e.target.value })}
                  required={f.key === 'name'}
                />
              </label>
            ))}
          </div>
          </div>
        </section>

        <section className="tk-card">
          <h2>{t('Toegang')}</h2>
          <p className="tk-muted tk-card-sub">{t('Welke medewerkers deze space zien. Eigenaren zien altijd alles.')}</p>
          <ul className="tk-access">
            {ws.members.map((m) => (
              <li key={m.id}>
                <label className="tk-check">
                  <input
                    type="checkbox"
                    checked={m.role === 'eigenaar' || space.memberIds.includes(m.id)}
                    disabled={m.role === 'eigenaar'}
                    onChange={() => toggleMember(m.id)}
                  />
                  <span>
                    <strong>{m.name}</strong>
                    <small>{t(m.role)}</small>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </section>

        <div className="tk-actions">
          <button className="tk-btn primary">{t('Opslaan')}</button>
        </div>
      </form>

      <section className="tk-card">
        <h2>{t('Logo en algemene voorwaarden')}</h2>
        <p className="tk-muted tk-card-sub">{t('Het logo staat op het voorblad van offertes. De algemene voorwaarden (pdf) gaan automatisch als bijlage mee met elke offerte.')}</p>
        <div className="tk-uploads">
          <div>
            <strong>{t('Logo')}</strong>
            {found.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="tk-logo-preview" src={`data:${found.logo.mediaType};base64,${found.logo.data}`} alt="" />
            ) : (
              <p className="tk-muted">{t('Nog geen logo')}</p>
            )}
            <DropZone accept="image/png,image/jpeg,image/svg+xml,image/webp" hint onFiles={(f) => upload('logo', f[0])}>
              <label className="tk-btn">
                {t(found.logo ? 'Vervangen' : 'Uploaden')}
                <input type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" hidden onChange={(e) => upload('logo', e.target.files?.[0])} />
              </label>
            </DropZone>
          </div>
          <div>
            <strong>{t('Algemene voorwaarden')}</strong>
            <p className="tk-muted">{found.terms ? `📄 ${found.terms.name}` : t('Nog geen voorwaarden')}</p>
            <DropZone accept="application/pdf" hint onFiles={(f) => upload('terms', f[0])}>
              <label className="tk-btn">
                {t(found.terms ? 'Vervangen' : 'Uploaden')}
                <input type="file" accept="application/pdf" hidden onChange={(e) => upload('terms', e.target.files?.[0])} />
              </label>
            </DropZone>
          </div>
        </div>
      </section>

      <section className="tk-card">
        <h2>{t('Ticketadres')}</h2>
        <p className="tk-muted tk-card-sub">{t('Mail naar dit adres wordt automatisch een ticket. Stuur je eigen mailadres hier naartoe door.')}</p>
        <div className="tk-copy">
          <code>{address}</code>
          <button type="button" className="tk-btn" onClick={copy}>
            {t('Kopiëren')}
          </button>
        </div>
      </section>

      <section className="tk-card">
        <h2>{t('Space verwijderen')}</h2>
        <p className="tk-muted tk-card-sub">{t('Verwijdert ook alle projecten, taken en tickets van deze space.')}</p>
        <button type="button" className="tk-btn danger" onClick={remove}>
          {t('Verwijderen')}
        </button>
      </section>
    </>
  );
}
