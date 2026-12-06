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

const IBAN_LENGTH: Record<string, number> = { NL: 18, PL: 28 };

/** Spaties weg, hoofdletters. */
export const cleanIban = (v: string) => v.toUpperCase().replace(/[\s.\-]/g, '');

/** "NL91ABNA0417164300" → "NL91 ABNA 0417 1643 00" */
export const showIban = (v: string) => cleanIban(v).replace(/(.{4})/g, '$1 ').trim();

/** Controle van een IBAN: formaat, lengte per land (Nederland en Polen) en het controlegetal (mod 97). */
export function ibanError(value: string): string | null {
  const v = cleanIban(value);
  if (!v) return null;
  const bad = 'IBAN: gebruik een geldig nummer, bijv. NL91 ABNA 0417 1643 00.';
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(v)) return bad;
  const len = IBAN_LENGTH[v.slice(0, 2)];
  if (len && v.length !== len) return bad;
  const moved = v.slice(4) + v.slice(0, 4);
  let rest = 0;
  for (const ch of moved) rest = Number(`${rest}${/\d/.test(ch) ? ch : ch.charCodeAt(0) - 55}`) % 97;
  return rest === 1 ? null : bad;
}
