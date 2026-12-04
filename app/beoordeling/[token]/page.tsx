'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Wordmark } from '../../components/icons';
import { portalT } from '@/lib/portal-i18n';
import '../../portal.css';

function Stars({ value, onChange, small, label }: { value: number; onChange: (n: number) => void; small?: boolean; label: string }) {
  return (
    <div className={small ? 'pt-stars small' : 'pt-stars'} role="radiogroup" aria-label={label}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" className={n <= value ? 'on' : ''} onClick={() => onChange(n)} role="radio" aria-checked={n === value} aria-label={`${n}`}>
          ★
        </button>
      ))}
    </div>
  );
}

/** Klantbeoordeling na afsluiting (punt 6). */
export default function Beoordeling() {
  const { token } = useParams<{ token: string }>();
  const [info, setInfo] = useState<{ subject: string; org: string; lang: string; type: string; done: boolean } | null>(null);
  const [missing, setMissing] = useState(false);
  const [r, setR] = useState({ score: 0, speed: 0, quality: 0, communication: 0, comment: '' });
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`/api/portal/beoordeling/${token}`, { cache: 'no-store' }).then(async (res) => (res.ok ? setInfo(await res.json()) : setMissing(true)));
  }, [token]);

  const s = portalT(info?.lang ?? 'pl');

  async function send() {
    setError('');
    if (r.score <= 3 && !r.comment.trim()) return setError(s.comment_required);
    const res = await fetch(`/api/portal/beoordeling/${token}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ score: r.score, speed: r.speed || undefined, quality: r.quality || undefined, communication: r.communication || undefined, comment: r.comment }),
    });
    if (res.ok) return setSent(true);
    const code = (await res.json()).error as string;
    setError(code === 'already' ? s.already : code === 'comment_required' ? s.comment_required : code === 'not_found' ? s.not_found : s.error);
  }

  return (
    <main className="pt">
      <div className="pt-wrap">
        <Wordmark size="md" />
        <section className="pt-card">
          {missing ? (
            <p className="pt-msg err">{s.not_found}</p>
          ) : !info ? null : info.done || sent ? (
            <p className="pt-msg ok">{sent ? s.thanks : s.already}</p>
          ) : (
            <>
              <h1>{s.rate_title}</h1>
              <p className="pt-lead">{s.q[info.type] ?? s.q.overig}</p>
              <p className="pt-lead">
                <strong>{info.subject}</strong> · {info.org}
              </p>
              <label>{s.rate_general}</label>
              <Stars value={r.score} onChange={(n) => setR({ ...r, score: n })} label={s.rate_general} />
              {r.score > 0 && (
                <>
                  <div className="pt-sub">
                    {(['speed', 'quality', 'communication'] as const).map((k) => (
                      <div key={k} className="pt-sub-row">
                        <span>
                          {s[k]} <small>({s.optional})</small>
                        </span>
                        <Stars small value={r[k]} onChange={(n) => setR({ ...r, [k]: n })} label={s[k]} />
                      </div>
                    ))}
                  </div>
                  <label>
                    {s.comment} {r.score >= 4 && <small>({s.optional})</small>}
                    <textarea rows={4} value={r.comment} onChange={(e) => setR({ ...r, comment: e.target.value })} placeholder={r.score <= 3 ? s.comment_required : ''} />
                  </label>
                  {error && <p className="pt-msg err">{error}</p>}
                  <p>
                    <button className="pt-btn primary" onClick={send}>
                      {s.send}
                    </button>
                  </p>
                </>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
}
