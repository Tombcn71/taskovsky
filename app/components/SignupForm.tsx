'use client';

import { useState, type FormEvent } from 'react';
import type { Lang } from '../i18n';
import type { HomeStrings } from '../home-i18n';

type Status = 'idle' | 'sending' | 'done' | 'error' | 'invalid';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SignupForm({ s, lang }: { s: HomeStrings; lang: Lang }) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<Status>('idle');

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!EMAIL_RE.test(email)) return setStatus('invalid');

    setStatus('sending');
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: process.env.NEXT_PUBLIC_WEB3FORMS_KEY,
          subject: `Nieuwe aanmelding TASKOVSKY: ${email}`,
          from_name: 'TASKOVSKY wachtlijst',
          email,
          taal: lang.toUpperCase(),
        }),
      });
      const data = await res.json();
      setStatus(data.success ? 'done' : 'error');
    } catch {
      setStatus('error');
    }
  }

  if (status === 'done') return <p className="success">✓ {s.success}</p>;

  return (
    <form className="signup" onSubmit={submit} noValidate>
      <div className="signup-row">
        <input
          type="email"
          placeholder={s.placeholder}
          aria-label={s.placeholder}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (status !== 'sending') setStatus('idle');
          }}
        />
        <button className="btn-primary" disabled={status === 'sending'}>
          {status === 'sending' ? s.sending : s.cta}
        </button>
      </div>
      {status === 'invalid' && <p className="form-error">{s.invalid}</p>}
      {status === 'error' && <p className="form-error">{s.error}</p>}
      <ul className="perks">
        {s.perks.map((p) => (
          <li key={p}>✓ {p}</li>
        ))}
      </ul>
    </form>
  );
}
