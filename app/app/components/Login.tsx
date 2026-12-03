'use client';

import { useState, type FormEvent } from 'react';
import { Wordmark } from '@/app/components/icons';
import { useStore } from '../lib/store';
import { t } from '../lib/i18n';
import AppLangSwitch from './AppLangSwitch';

export default function Login() {
  const { ws, login } = useStore();
  const hasWorkspace = Boolean(ws);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [orgName, setOrgName] = useState('');

  function submit(e: FormEvent) {
    e.preventDefault();
    login(name.trim() || email, email.trim(), orgName.trim() || t('Mijn administratiekantoor'));
  }

  return (
    <div className="tk-login">
      <div className="tk-login-lang">
        <AppLangSwitch />
      </div>
      <form className="tk-login-card" onSubmit={submit}>
        <div className="tk-brand">
          <Wordmark size="md" />
        </div>
        <h1>{t(hasWorkspace ? 'Inloggen' : 'Start je kantoor')}</h1>
        <p className="tk-muted">
          {hasWorkspace
            ? t('Log in bij {org}. Uitgenodigde medewerkers loggen in met hun e-mailadres.', { org: ws!.orgName })
            : t('Maak een omgeving aan voor je administratiekantoor. Je wordt automatisch eigenaar.')}
        </p>

        {!hasWorkspace && (
          <label>
            {t('Naam kantoor')}
            <input value={orgName} onChange={(e) => setOrgName(e.target.value)} placeholder={t('Administratiekantoor Jansen')} required />
          </label>
        )}
        <label>
          {t('Je naam')}
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('Voornaam Achternaam')} required={!hasWorkspace} />
        </label>
        <label>
          E-mail
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t('naam@kantoor.nl')} required />
        </label>
        <button className="tk-btn primary">{t(hasWorkspace ? 'Inloggen' : 'Account aanmaken')}</button>
        <p className="tk-note">{t('Prototype: er wordt niets naar een server gestuurd, alles blijft in deze browser.')}</p>
      </form>
    </div>
  );
}
