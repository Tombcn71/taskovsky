'use client';

import Link from 'next/link';
import { useWorkspace } from '../lib/store';
import { t } from '../lib/i18n';
import { PageHead } from '../components/ui';
import { useToast } from '../components/feedback';
import { CLERK_ON } from '@/lib/clerk-config';

/** Instellingen: kantoorgegevens, spaces en abonnement op één plek. */
export default function Instellingen() {
  const { ws, space, isOwner, update } = useWorkspace();
  const toast = useToast();
  async function setStaffSees(value: boolean) {
    try {
      if (CLERK_ON) {
        const res = await fetch('/api/settings/tax-ids', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ value }) });
        if (!res.ok) throw new Error();
      }
      update((w) => ({ ...w, staffSeesTaxIds: value }));
      toast(t('Opgeslagen'));
    } catch {
      toast(t('Opslaan is niet gelukt.'), 'error');
    }
  }
  const items = [
    { href: space ? `/app/spaces/${space.id}` : '/app/spaces', title: t('Kantoorgegevens'), text: t('Naam, adres, KvK, logo, algemene voorwaarden en het ticketadres van {name}.', { name: space?.name ?? '' }), owner: true },
    { href: '/app/spaces', title: t('Spaces'), text: t('Je kantoren ({n}). Wissel van kantoor of maak een nieuwe space.', { n: ws.spaces.length }), owner: false },
    { href: '/app/abonnement', title: t('Abonnement'), text: t('Je pakket bij taskovsky, gebruik en betalingen.'), owner: false },
    { href: '/app/documenten?tab=sjablonen', title: t('Sjablonen'), text: t('Brieven, contracten, berichten en sjablonen met velden.'), owner: false },
  ].filter((x) => !x.owner || isOwner);
  return (
    <>
      <PageHead title={t('Instellingen')} sub={space?.name} />
      <div className="tk-cards">
        {items.map((x) => (
          <Link key={x.href} href={x.href} className="tk-card tk-client">
            <h3>{x.title}</h3>
            <p className="tk-muted">{x.text}</p>
          </Link>
        ))}
      </div>
      {isOwner && (
        <section className="tk-card tk-setting">
          <label>
            <input type="checkbox" checked={ws.staffSeesTaxIds === true} onChange={(e) => setStaffSees(e.target.checked)} />
            <span>
              <strong>{t('Medewerkers mogen het BSN en het omzetbelastingnummer van klanten zien')}</strong>
              <span className="tk-muted">{t('Uit: alleen jij (de eigenaar) ziet deze nummers. De nummers worden dan niet eens naar de medewerkers gestuurd.')}</span>
            </span>
          </label>
        </section>
      )}
    </>
  );
}
