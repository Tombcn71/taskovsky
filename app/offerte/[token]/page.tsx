'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import QuoteDocument from '../../components/QuoteDocument';
import type { Quote, QuoteSignature } from '../../app/lib/types';
import { Wordmark } from '../../components/icons';
import { portalT } from '@/lib/portal-i18n';
import '../../portal.css';
import '../../quote.css';

type Data = { status: string; sent: NonNullable<Quote['sent']>; signature?: QuoteSignature; lang: string; hasTerms: boolean };

/** Klant bekijkt de offerte en de voorwaarden en accepteert met naam, e-mail en een vinkje (punt 8). */
export default function OfferteKlant() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<Data | null>(null);
  const [missing, setMissing] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => fetch(`/api/portal/offerte/${token}`, { cache: 'no-store' }).then(async (r) => (r.ok ? setData(await r.json()) : setMissing(true)));
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const s = portalT(data?.lang ?? 'pl');

  async function accept() {
    setError('');
    if (!name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError(s.err_details);
    if (!agree) return setError(s.err_agree);
    setBusy(true);
    const res = await fetch(`/api/portal/offerte/${token}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, accepted: true, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }),
    });
    setBusy(false);
    if (!res.ok) {
      const code = (await res.json()).error;
      return setError(code === 'details' ? s.err_details : code === 'accept' ? s.err_agree : code === 'already' ? s.accepted_on : s.error);
    }
    load();
  }

  if (missing)
    return (
      <main className="pt">
        <div className="pt-wrap">
          <Wordmark size="md" />
          <p className="pt-msg err">{s.not_found}</p>
        </div>
      </main>
    );
  if (!data) return null;
  const accepted = data.status === 'geaccepteerd';

  return (
    <main className="pt pt-wide">
      <div className="pt-wrap">
        <h1>{s.quote_title}</h1>
        <QuoteDocument q={data.sent} org={data.sent.org} customer={data.sent.customerSnapshot} signature={data.signature} termsName={data.sent.termsName} />
        <section className="pt-card">
          {data.hasTerms && (
            <p>
              <a className="pt-btn" href={`/api/portal/offerte/${token}/voorwaarden`} target="_blank" rel="noreferrer">
                {s.terms_open}
              </a>
            </p>
          )}
          {accepted ? (
            <>
              <p className="pt-msg ok">{s.accepted_on}</p>
              <p>
                <button className="pt-btn primary" onClick={() => window.print()}>
                  {s.print}
                </button>
              </p>
            </>
          ) : (
            <>
              <h2 className="pt-h2">{s.accept_title}</h2>
              <label>
                {s.your_name}
                <input className="pt-input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
              </label>
              <label>
                {s.your_email}
                <input className="pt-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
              </label>
              <label className="pt-agree">
                <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                <span>{s.agree}</span>
              </label>
              {error && <p className="pt-msg err">{error}</p>}
              <button className="pt-btn primary pt-accept" onClick={accept} disabled={busy}>
                {s.accept_btn}
              </button>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
