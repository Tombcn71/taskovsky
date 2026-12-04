'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { Wordmark } from '../../components/icons';
import QuoteDocument from '../../components/QuoteDocument';
import type { Quote, QuoteSignature } from '../../app/lib/types';
import { portalT } from '@/lib/portal-i18n';
import '../../portal.css';
import '../../quote.css';

type Data = { status: string; sent: NonNullable<Quote['sent']>; signature?: QuoteSignature; lang: string; hasTerms: boolean };

/** Klant bekijkt de offerte, opent de voorwaarden en tekent (punt 8). */
export default function OfferteKlant() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<Data | null>(null);
  const [missing, setMissing] = useState(false);
  const [mode, setMode] = useState<'draw' | 'type'>('draw');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [drawn, setDrawn] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);

  const load = () => fetch(`/api/portal/offerte/${token}`, { cache: 'no-store' }).then(async (r) => (r.ok ? setData(await r.json()) : setMissing(true)));
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // tekenen met vinger of muis
  useEffect(() => {
    const c = canvas.current;
    if (!c || mode !== 'draw') return;
    const ctx = c.getContext('2d')!;
    const ratio = window.devicePixelRatio || 1;
    c.width = c.offsetWidth * ratio;
    c.height = c.offsetHeight * ratio;
    ctx.scale(ratio, ratio);
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#0f172a';
    let down = false;
    const pos = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top] as const;
    };
    const start = (e: PointerEvent) => {
      down = true;
      c.setPointerCapture(e.pointerId);
      const [x, y] = pos(e);
      ctx.beginPath();
      ctx.moveTo(x, y);
    };
    const move = (e: PointerEvent) => {
      if (!down) return;
      const [x, y] = pos(e);
      ctx.lineTo(x, y);
      ctx.stroke();
      setDrawn(true);
    };
    const end = () => (down = false);
    c.addEventListener('pointerdown', start);
    c.addEventListener('pointermove', move);
    c.addEventListener('pointerup', end);
    c.addEventListener('pointerleave', end);
    return () => {
      c.removeEventListener('pointerdown', start);
      c.removeEventListener('pointermove', move);
      c.removeEventListener('pointerup', end);
      c.removeEventListener('pointerleave', end);
    };
  }, [mode, data]);

  const s = portalT(data?.lang ?? 'pl');

  function clear() {
    const c = canvas.current;
    c?.getContext('2d')?.clearRect(0, 0, c.width, c.height);
    setDrawn(false);
  }

  async function accept() {
    setError('');
    if (!name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError(s.err_details);
    if (mode === 'draw' ? !drawn : !name.trim()) return setError(s.err_signature);
    setBusy(true);
    const res = await fetch(`/api/portal/offerte/${token}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        email,
        image: mode === 'draw' ? canvas.current?.toDataURL('image/png') : undefined,
        typed: mode === 'type' ? name : undefined,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }),
    });
    setBusy(false);
    if (!res.ok) {
      const code = (await res.json()).error;
      return setError(code === 'details' ? s.err_details : code === 'signature' ? s.err_signature : s.error);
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
              <h2 className="pt-h2">{s.sign_title}</h2>
              <div className="pt-modes">
                <button className={mode === 'draw' ? 'pt-btn primary' : 'pt-btn'} onClick={() => setMode('draw')}>
                  {s.sign_draw}
                </button>
                <button className={mode === 'type' ? 'pt-btn primary' : 'pt-btn'} onClick={() => setMode('type')}>
                  {s.sign_type}
                </button>
              </div>
              <label>
                {s.your_name}
                <input className="pt-input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
              </label>
              <label>
                {s.your_email}
                <input className="pt-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
              </label>
              {mode === 'draw' ? (
                <div className="pt-pad">
                  <canvas ref={canvas} aria-label={s.sign_here} />
                  {!drawn && <span>{s.sign_here}</span>}
                  <button type="button" className="pt-link" onClick={clear}>
                    {s.sign_clear}
                  </button>
                </div>
              ) : (
                <div className="pt-typed">{name || '…'}</div>
              )}
              {error && <p className="pt-msg err">{error}</p>}
              <button className="pt-btn primary pt-accept" onClick={accept} disabled={busy}>
                ✓ {s.accept}
              </button>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
