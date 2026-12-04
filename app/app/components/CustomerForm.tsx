'use client';

import { useState, type FormEvent } from 'react';
import { useWorkspace } from '../lib/store';
import type { Customer } from '../lib/types';
import { CUSTOMER_LANGS } from '../lib/customers';
import { t } from '../lib/i18n';

const EMPTY: Omit<Customer, 'id' | 'spaceId'> = {
  name: '',
  kind: 'bedrijf',
  contact: '',
  email: '',
  phone: '',
  address: '',
  postcode: '',
  city: '',
  kvk: '',
  bsn: '',
  btw: '',
  language: 'pl',
  notes: '',
};

/** Klantkaart aanmaken of bewerken. */
export default function CustomerForm({ initial, onDone }: { initial?: Customer; onDone: (id: string) => void }) {
  const { space, update, uid } = useWorkspace();
  const [c, setC] = useState<Omit<Customer, 'id' | 'spaceId'>>(initial ?? EMPTY);
  const set = (k: keyof typeof c) => (e: { target: { value: string } }) => setC({ ...c, [k]: e.target.value });

  function submit(e: FormEvent) {
    e.preventDefault();
    const id = initial?.id ?? uid();
    const row: Customer = { ...c, id, spaceId: initial?.spaceId ?? space?.id ?? '' };
    update(
      (w) => ({ ...w, customers: initial ? (w.customers ?? []).map((x) => (x.id === id ? row : x)) : [...(w.customers ?? []), row] }),
      `${initial ? 'Klant bijgewerkt' : 'Klant toegevoegd'}: ${row.name}`,
    );
    onDone(id);
  }

  return (
    <form className="tk-form" onSubmit={submit}>
      <div className="tk-grid-2">
        <label>
          {t('Naam')}
          <input value={c.name} onChange={set('name')} required />
        </label>
        <label>
          {t('Soort')}
          <select value={c.kind} onChange={set('kind')}>
            <option value="bedrijf">{t('Bedrijf')}</option>
            <option value="particulier">{t('Particulier')}</option>
          </select>
        </label>
        <label>
          {t('Contactpersoon')}
          <input value={c.contact} onChange={set('contact')} />
        </label>
        <label>
          {t('Voorkeurstaal')}
          <select value={c.language} onChange={set('language')}>
            {CUSTOMER_LANGS.map((l) => (
              <option key={l.code} value={l.code}>
                {t(l.label)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('E-mail')}
          <input type="email" value={c.email} onChange={set('email')} />
        </label>
        <label>
          {t('Telefoon')}
          <input value={c.phone} onChange={set('phone')} />
        </label>
        <label className="tk-span-2">
          {t('Adres')}
          <input value={c.address} onChange={set('address')} />
        </label>
        <label>
          {t('Postcode')}
          <input value={c.postcode} onChange={set('postcode')} />
        </label>
        <label>
          {t('Plaats')}
          <input value={c.city} onChange={set('city')} />
        </label>
        {c.kind === 'bedrijf' ? (
          <>
            <label>
              {t('KvK-nummer')}
              <input value={c.kvk} onChange={set('kvk')} inputMode="numeric" />
            </label>
            <label>
              {t('Btw-nummer')}
              <input value={c.btw} onChange={set('btw')} />
            </label>
          </>
        ) : (
          <label>
            {t('BSN')}
            <input value={c.bsn} onChange={set('bsn')} inputMode="numeric" />
          </label>
        )}
        <label className="tk-span-2">
          {t('Notities')}
          <textarea rows={3} value={c.notes} onChange={set('notes')} />
        </label>
      </div>
      <button className="tk-btn primary">{t('Opslaan')}</button>
    </form>
  );
}
