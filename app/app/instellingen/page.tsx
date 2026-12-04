'use client';

import Link from 'next/link';
import { useWorkspace } from '../lib/store';
import { t } from '../lib/i18n';
import { PageHead } from '../components/ui';

/** Instellingen: kantoorgegevens, spaces en abonnement op één plek. */
export default function Instellingen() {
  const { ws, space, isOwner } = useWorkspace();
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
    </>
  );
}
