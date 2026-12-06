'use client';

import { useState, type FormEvent } from 'react';
import { useWorkspace } from '../lib/store';
import type { Customer } from '../lib/types';
import { CUSTOMER_LANGS } from '../lib/customers';
import { t } from '../lib/i18n';
import { COUNTRIES, countryOf, vatIdError, vatTaxError, cleanVat, cleanIban, ibanError } from '@/lib/vat';
import { useToast } from './feedback';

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
  vatIdentificationNumber: '',
  vatTaxNumber: '',
  iban: '',
  country: 'NL',
  language: 'pl',
  notes: '',
};

/** Klantkaart aanmaken of bewerken. */
export default function CustomerForm({ initial, onDone }: { initial?: Customer; onDone: (id: string) => void }) {
  const { ws, space, update, uid } = useWorkspace();
  const toast = useToast();
  const seeTax = ws.taxIdsVisible !== false;
  const [c, setC] = useState<Omit<Customer, 'id' | 'spaceId'>>(initial ?? EMPTY);
  const set = (k: keyof typeof c) => (e: { target: { value: string } }) => setC({ ...c, [k]: e.target.value });

  function submit(e: FormEvent) {
    e.preventDefault();
    const country = countryOf(c.country);
    const problem = ibanError(c.iban ?? '') ?? vatIdError(country, c.vatIdentificationNumber) ?? (seeTax ? vatTaxError(country, c.vatTaxNumber ?? '') : null);
    if (problem) return toast(t(problem), 'error');
    const id = initial?.id ?? uid();
    const row: Customer = { ...c, vatIdentificationNumber: cleanVat(c.vatIdentificationNumber), vatTaxNumber: cleanVat(c.vatTaxNumber ?? ''), iban: cleanIban(c.iban ?? ''), country, id, spaceId: initial?.spaceId ?? space?.id ?? '' };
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
        <label>
          {t('Land')}
          <select value={countryOf(c.country)} onChange={set('country')}>
            {COUNTRIES.map((x) => (
              <option key={x.code} value={x.code}>
                {t(x.name)}
              </option>
            ))}
          </select>
        </label>
        {c.kind === 'bedrijf' && (
          <label>
            {t('KvK-nummer')}
            <input value={c.kvk} onChange={set('kvk')} inputMode="numeric" />
          </label>
        )}
        <label className="tk-span-2">
          {t('IBAN')}
          <input value={c.iban ?? ''} onChange={set('iban')} placeholder="NL91 ABNA 0417 1643 00" />
        </label>
        <label>
          {t('Btw-identificatienummer')}
          <input value={c.vatIdentificationNumber} onChange={set('vatIdentificationNumber')} placeholder={countryOf(c.country) === 'NL' ? 'NL123456789B01' : 'PL1234567890'} />
        </label>
        {c.kind === 'bedrijf' && countryOf(c.country) === 'NL' && seeTax && (
          <label>
            {t('Omzetbelastingnummer')}
            <input value={c.vatTaxNumber ?? ''} onChange={set('vatTaxNumber')} placeholder="123456789B01" />
          </label>
        )}
        {c.kind === 'particulier' && seeTax && (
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
