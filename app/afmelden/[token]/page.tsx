'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Wordmark } from '../../components/icons';
import '../../portal.css';

const TEXT = {
  nl: { title: 'Afmelden', lead: 'Wil je geen mails meer ontvangen van {org}?', btn: 'Afmelden', done: 'Je bent afgemeld. Je ontvangt geen mailings meer.', missing: 'Deze link werkt niet meer.', error: 'Er ging iets mis. Probeer het opnieuw.' },
  pl: { title: 'Wypisz się', lead: 'Czy nie chcesz już otrzymywać wiadomości od {org}?', btn: 'Wypisz mnie', done: 'Zostałeś wypisany. Nie będziesz już otrzymywać wiadomości.', missing: 'Ten link już nie działa.', error: 'Coś poszło nie tak. Spróbuj ponownie.' },
  en: { title: 'Unsubscribe', lead: 'Do you no longer want to receive emails from {org}?', btn: 'Unsubscribe', done: 'You are unsubscribed. You will not receive mailings anymore.', missing: 'This link no longer works.', error: 'Something went wrong. Please try again.' },
};

/** Klant meldt zich af voor mailings, zonder inloggen. */
export default function Afmelden() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<{ org: string; lang: string; done: boolean } | null>(null);
  const [missing, setMissing] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => {
    fetch(`/api/portal/afmelden/${token}`, { cache: 'no-store' }).then(async (r) => (r.ok ? setData(await r.json()) : setMissing(true)));
  }, [token]);
  const s = TEXT[(data?.lang === 'nl' || data?.lang === 'pl' ? data.lang : 'en') as keyof typeof TEXT];

  async function go() {
    setError(false);
    const r = await fetch(`/api/portal/afmelden/${token}`, { method: 'POST' });
    if (r.ok) setDone(true);
    else setError(true);
  }

  return (
    <main className="pt">
      <div className="pt-wrap">
        <Wordmark size="md" />
        <section className="pt-card">
          {missing ? (
            <p className="pt-msg err">{TEXT.en.missing}</p>
          ) : !data ? null : done || data.done ? (
            <p className="pt-msg ok">{s.done}</p>
          ) : (
            <>
              <h1>{s.title}</h1>
              <p className="pt-lead">{s.lead.replace('{org}', data.org)}</p>
              <button className="pt-btn primary" onClick={go}>
                {s.btn}
              </button>
              {error && <p className="pt-msg err">{s.error}</p>}
            </>
          )}
        </section>
      </div>
    </main>
  );
}
