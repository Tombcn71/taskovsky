/** Controle van btw-nummers per land. Een land erbij = één regel in COUNTRIES. */
export type Country = 'NL' | 'PL';

export const COUNTRIES: { code: Country; name: string; /** Heeft dit land een apart omzetbelastingnummer? */ taxNumber: boolean }[] = [
  { code: 'NL', name: 'Nederland', taxNumber: true },
  { code: 'PL', name: 'Polen', taxNumber: false },
];

export const countryOf = (c?: string): Country => (c === 'PL' ? 'PL' : 'NL');

/** Hoofdletters, zonder spaties, punten en streepjes. */
export const cleanVat = (v: string) => v.toUpperCase().replace(/[\s.\-]/g, '');

/** Het NIP (Polen) heeft een controlecijfer. */
function nipOk(nip: string) {
  if (!/^\d{10}$/.test(nip)) return false;
  const w = [6, 5, 7, 2, 3, 4, 5, 6, 7];
  const sum = w.reduce((a, x, i) => a + x * Number(nip[i]), 0) % 11;
  return sum !== 10 && sum === Number(nip[9]);
}

/** Geeft een foutmelding (Nederlandse sleutel voor t()), of null als het nummer klopt of leeg is. */
export function vatIdError(country: Country, value: string): string | null {
  const v = cleanVat(value);
  if (!v) return null;
  if (country === 'NL') return /^NL\d{9}B\d{2}$/.test(v) ? null : 'Btw-identificatienummer: gebruik NL, 9 cijfers, B en 2 cijfers (NL123456789B01).';
  return /^PL\d{10}$/.test(v) && nipOk(v.slice(2)) ? null : 'Btw-nummer: gebruik PL en het NIP van 10 cijfers (PL1234567890).';
}

export function vatTaxError(country: Country, value: string): string | null {
  const v = cleanVat(value);
  if (!v) return null;
  if (country !== 'NL') return null;
  return /^\d{9}B\d{2}$/.test(v) ? null : 'Omzetbelastingnummer: gebruik 9 cijfers, B en 2 cijfers (123456789B01).';
}
