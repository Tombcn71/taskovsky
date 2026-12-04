'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Wordmark } from '../../components/icons';
import { fill, portalT } from '@/lib/portal-i18n';
import '../../portal.css';

interface Data {
  subject: string;
  org: string;
  lang: string;
  items: { id: string; label: string; uploaded: boolean; fileName: string }[];
}

const toBase64 = (f: File) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1] ?? '');
    r.onerror = () => reject(r.error);
    r.readAsDataURL(f);
  });

/** Klant levert documenten aan via de link uit het bericht (punt 2). */
export default function Aanleveren() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<Data | null>(null);
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const res = await fetch(`/api/portal/aanleveren/${token}`, { cache: 'no-store' });
    if (!res.ok) return setMissing(true);
    setData(await res.json());
  }, [token]);
  useEffect(() => {
    load();
  }, [load]);

  const s = portalT(data?.lang ?? 'pl');

  async function upload(itemId: string, f: File | undefined) {
    if (!f) return;
    setError('');
    if (f.size > 3 * 1024 * 1024) return setError(s.too_big);
    setBusy(itemId);
    try {
      const res = await fetch(`/api/portal/aanleveren/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId, file: { name: f.name, mediaType: f.type || 'application/pdf', data: await toBase64(f) } }),
      });
      if (!res.ok) throw new Error();
      await load();
    } catch {
      setError(s.error);
    } finally {
      setBusy('');
    }
  }

  return (
    <main className="pt">
      <div className="pt-wrap">
        <Wordmark size="md" />
        <section className="pt-card">
          {missing ? (
            <p className="pt-msg err">{s.not_found}</p>
          ) : !data ? null : (
            <>
              <h1>{s.upload_title}</h1>
              <p className="pt-lead">{fill(s.upload_lead, { org: data.org, subject: data.subject })}</p>
              <div className="pt-items">
                {data.items.map((i) => (
                  <div key={i.id} className={i.uploaded ? 'pt-item done' : 'pt-item'}>
                    <div>
                      <strong>{i.label}</strong>
                      {i.uploaded && (
                        <small>
                          ✓ {s.received} · {i.fileName}
                        </small>
                      )}
                    </div>
                    <label className="pt-btn">
                      {busy === i.id ? s.uploading : s.choose}
                      <input type="file" accept="application/pdf,image/*" disabled={Boolean(busy)} onChange={(e) => upload(i.id, e.target.files?.[0])} />
                    </label>
                  </div>
                ))}
              </div>
              {error && <p className="pt-msg err">{error}</p>}
              {data.items.length > 0 && data.items.every((i) => i.uploaded) && <p className="pt-msg ok">{s.all_done}</p>}
            </>
          )}
        </section>
        <p className="pt-foot">{data?.org}</p>
      </div>
    </main>
  );
}
