'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Wordmark } from '../../components/icons';
import { portalT } from '@/lib/portal-i18n';
import '../../portal.css';

interface Data {
  customer: string;
  org: string;
  lang: string;
  quotes: { number: string; title: string; status: string; token: string; date: string }[];
  agreements: { id: string; group: string; type: string; title: string; subject: string; signedAt: string; file: boolean; quoteToken: string | null }[];
}

/** Klantportaal: offertes en overeenkomsten van de klant (punt 9). */
export default function Portaal() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<Data | null>(null);
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    fetch(`/api/portal/klant/${token}`, { cache: 'no-store' }).then(async (r) => (r.ok ? setData(await r.json()) : setMissing(true)));
  }, [token]);
  const s = portalT(data?.lang ?? 'pl');
  const date = (d: string) => (d ? new Date(d.length === 10 ? `${d}T12:00:00` : d).toLocaleDateString(data?.lang === 'nl' ? 'nl-NL' : data?.lang === 'en' ? 'en-GB' : 'pl-PL') : '');

  const agreementList = (group: string) => {
    const list = data?.agreements.filter((a) => a.group === group) ?? [];
    return list.length === 0 ? (
      <p className="pt-lead">{s.none}</p>
    ) : (
      <div className="pt-items">
        {list.map((a) => (
          <div key={a.id} className="pt-item">
            <div>
              <strong>{a.title}</strong>
              <span className="pt-lead">
                {[a.subject, date(a.signedAt)].filter(Boolean).join(' · ')}
              </span>
            </div>
            {a.quoteToken ? (
              <a className="pt-btn" href={`/offerte/${a.quoteToken}`}>
                {s.open}
              </a>
            ) : (
              a.file && (
                <a className="pt-btn" href={`/api/portal/klant/${token}/bestand/${a.id}`}>
                  {s.download}
                </a>
              )
            )}
          </div>
        ))}
      </div>
    );
  };

  return (
    <main className="pt">
      <div className="pt-wrap">
        <Wordmark size="md" />
        {missing ? (
          <p className="pt-msg err">{s.not_found}</p>
        ) : !data ? null : (
          <>
            <section className="pt-card">
              <h1>{s.portal_title}</h1>
              <p className="pt-lead">
                {data.customer} · {data.org}
              </p>
            </section>
            <section className="pt-card">
              <h2 className="pt-h2">{s.my_quotes}</h2>
              {data.quotes.length === 0 ? (
                <p className="pt-lead">{s.none}</p>
              ) : (
                <div className="pt-items">
                  {data.quotes.map((q) => (
                    <div key={q.token} className={q.status === 'geaccepteerd' ? 'pt-item done' : 'pt-item'}>
                      <div>
                        <strong>
                          {q.number} · {q.title}
                        </strong>
                        <span className="pt-lead">
                          {q.status === 'geaccepteerd' ? s.st_geaccepteerd : s.st_verzonden} · {date(q.date)}
                        </span>
                      </div>
                      <a className="pt-btn" href={`/offerte/${q.token}`}>
                        {s.open}
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </section>
            <section className="pt-card">
              <h2 className="pt-h2">{s.my_agreements}</h2>
              {agreementList('kantoor')}
            </section>
            <section className="pt-card">
              <h2 className="pt-h2">{s.other_agreements}</h2>
              {agreementList('overig')}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
