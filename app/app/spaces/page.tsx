'use client';

import Link from 'next/link';
import { useStore, useWorkspace } from '../lib/store';
import { t } from '../lib/i18n';
import { removeSpace } from '../lib/spaces';
import { PageHead } from '../components/ui';
import { useConfirm, useToast } from '../components/feedback';

export default function Spaces() {
  const { ws: all } = useStore();
  const { ws, isOwner, update } = useWorkspace();
  const confirm = useConfirm();
  const toast = useToast();
  if (!all) return null;
  const activeCount = ws.spaces.filter((s) => !s.inactive).length;

  function toggle(id: string, name: string, inactive: boolean) {
    if (inactive && activeCount <= 1) return toast(t('Je hebt minimaal één actieve space nodig.'), 'error');
    update((w) => {
      const spaces = w.spaces.map((s) => (s.id === id ? { ...s, inactive: inactive || undefined } : s));
      const current = spaces.find((s) => s.id === w.currentSpaceId);
      return { ...w, spaces, currentSpaceId: current && !current.inactive ? current.id : (spaces.find((s) => !s.inactive) ?? spaces[0]).id };
    }, `${inactive ? 'Space op inactief gezet' : 'Space weer actief'}: ${name}`);
    toast(inactive ? t('{name} is inactief en staat niet meer in de tabbladen.', { name }) : t('{name} is weer actief.', { name }));
  }

  async function remove(id: string, name: string) {
    if (ws.spaces.length <= 1) return toast(t('Je hebt minimaal één space nodig.'), 'error');
    if (!(await confirm({ title: t('Space verwijderen'), text: t('{name} en alles erin verwijderen (projecten, taken, tickets, klanten, documenten en post)? Dit kan niet ongedaan worden gemaakt. Wil je het alleen verbergen? Zet de space dan op inactief.', { name }), danger: true }))) return;
    update((w) => removeSpace(w, id), `Space verwijderd: ${name}`);
  }

  return (
    <>
      <PageHead title={t('Spaces')} sub={t('Wijzig de naam en gegevens van een space, zet hem op inactief of verwijder hem.')} />
      <div className="tk-cards">
        {ws.spaces.map((s) => {
          const ids = new Set(all.clients.filter((c) => c.spaceId === s.id).map((c) => c.id));
          const openTasks = all.tasks.filter((x) => ids.has(x.clientId) && x.status !== 'klaar').length;
          const openTickets = all.tickets.filter((x) => ids.has(x.clientId) && x.status !== 'afgehandeld').length;
          return (
            <div key={s.id} className={s.inactive ? 'tk-card tk-client tk-space-card inactive' : 'tk-card tk-client tk-space-card'}>
              <Link href={`/app/spaces/${s.id}`} className="tk-space-link">
                <span className="tk-space-initial">{s.name.slice(0, 1).toUpperCase()}</span>
                <h3>
                  {s.name} {s.inactive && <span className="tk-pill">{t('Inactief')}</span>}
                </h3>
                <div className="tk-client-meta">
                  <span>{t('{n} projecten', { n: ids.size })}</span>
                  <span>{t('{n} open taken', { n: openTasks })}</span>
                  <span>{t('{n} open tickets', { n: openTickets })}</span>
                </div>
              </Link>
              {isOwner && (
                <div className="tk-space-actions">
                  <Link href={`/app/spaces/${s.id}`} className="tk-btn">
                    {t('Naam en gegevens')}
                  </Link>
                  <button className="tk-btn" onClick={() => toggle(s.id, s.name, !s.inactive)}>
                    {s.inactive ? t('Weer actief maken') : t('Inactief maken')}
                  </button>
                  <button className="tk-btn danger" onClick={() => remove(s.id, s.name)}>
                    {t('Verwijderen')}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
