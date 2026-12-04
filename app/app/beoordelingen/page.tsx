'use client';

import Link from 'next/link';
import { useWorkspace } from '../lib/store';
import type { Rating } from '../lib/types';
import { t } from '../lib/i18n';
import { Empty, PageHead, formatDate } from '../components/ui';

const avg = (list: (number | undefined)[]) => {
  const v = list.filter((x): x is number => typeof x === 'number');
  return v.length ? (v.reduce((a, b) => a + b, 0) / v.length).toFixed(1) : '—';
};

/** Beoordelingen volgen: algemeen en per deelscore, per klant en per verantwoordelijke (punt 6). */
export default function Beoordelingen() {
  const { ws, space, memberName, customerOf } = useWorkspace();
  const rated = ws.tickets.filter((x) => x.rating).sort((a, b) => (b.rating?.at ?? '').localeCompare(a.rating?.at ?? ''));
  const ratings = rated.map((x) => x.rating as Rating);

  const group = (key: (x: (typeof rated)[number]) => string) => {
    const map = new Map<string, Rating[]>();
    for (const x of rated) map.set(key(x), [...(map.get(key(x)) ?? []), x.rating as Rating]);
    return [...map.entries()];
  };
  const table = (rows: [string, Rating[]][], head: string) => (
    <table>
      <thead>
        <tr>
          <th>{head}</th>
          <th>{t('Aantal')}</th>
          <th>{t('Algemeen')}</th>
          <th>{t('Reactiesnelheid')}</th>
          <th>{t('Kwaliteit')}</th>
          <th>{t('Communicatie')}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, list]) => (
          <tr key={name}>
            <td>{name}</td>
            <td>{list.length}</td>
            <td>{avg(list.map((r) => r.score))}</td>
            <td>{avg(list.map((r) => r.speed))}</td>
            <td>{avg(list.map((r) => r.quality))}</td>
            <td>{avg(list.map((r) => r.communication))}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <>
      <PageHead title={t('Beoordelingen')} space={space?.name} sub={t('Beoordelingen van klanten na het afsluiten van een ticket.')} />
      {rated.length === 0 ? (
        <Empty>{t('Nog geen beoordelingen.')}</Empty>
      ) : (
        <>
          <div className="tk-stats">
            {[
              [t('Algemeen'), avg(ratings.map((r) => r.score))],
              [t('Reactiesnelheid'), avg(ratings.map((r) => r.speed))],
              [t('Kwaliteit'), avg(ratings.map((r) => r.quality))],
              [t('Communicatie'), avg(ratings.map((r) => r.communication))],
            ].map(([l, v]) => (
              <div key={l} className="tk-stat">
                <span>{l}</span>
                <strong>{v}★</strong>
              </div>
            ))}
          </div>
          <section className="tk-card tk-overview">
            <h2>{t('Per klant')}</h2>
            {table(group((x) => customerOf(x.clientId)?.name ?? t('Geen klant')), t('Klant'))}
          </section>
          <section className="tk-card tk-overview">
            <h2>{t('Per verantwoordelijke')}</h2>
            {table(group((x) => memberName(x.assigneeId ?? '')), t('Verantwoordelijke'))}
          </section>
          <section className="tk-card">
            <h2>{t('Laatste beoordelingen')}</h2>
            <ul className="tk-list">
              {rated.map((x) => (
                <li key={x.id}>
                  <Link href={`/app/tickets/${x.id}`}>
                    <strong>
                      {'★'.repeat(x.rating?.score ?? 0)} {x.subject}
                    </strong>
                    <small>
                      {customerOf(x.clientId)?.name ?? '—'} · {formatDate(x.rating?.at ?? '')}
                      {x.rating?.comment && ` · "${x.rating.comment}"`}
                    </small>
                  </Link>
                  {x.attention && <span className="tk-pill s-open">{t('Aandacht nodig')}</span>}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </>
  );
}
