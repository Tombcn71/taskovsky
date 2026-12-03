'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { useWorkspace } from '../../lib/store';
import { ticketAddress } from '../../lib/seed';
import type { Space } from '../../lib/types';
import { t } from '../../lib/i18n';
import { Empty, PageHead } from '../../components/ui';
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
    if (!(await confirm({ title: t('Space verwijderen'), text: t('{name} en alle projecten, taken en tickets verwijderen?', { name: found!.name }), danger: true }))) return;
    update((w) => {
      const projectIds = new Set(w.clients.filter((c) => c.spaceId === id).map((c) => c.id));
      const spaces = w.spaces.filter((s) => s.id !== id);
      return {
        ...w,
        spaces,
        currentSpaceId: w.currentSpaceId === id ? spaces[0].id : w.currentSpaceId,
        clients: w.clients.filter((c) => c.spaceId !== id),
        tasks: w.tasks.filter((x) => !projectIds.has(x.clientId)),
        tickets: w.tickets.filter((x) => !projectIds.has(x.clientId)),
      };
    }, `Space verwijderd: ${found!.name}`);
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
