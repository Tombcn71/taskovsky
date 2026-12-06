import type { Customer, FieldDef, Space } from './types';

/** Velden van de klantkaart die een sjabloon kan gebruiken (bron "klant"). */
export const CUSTOMER_KEYS: { key: string; label: string; get: (c: Customer) => string }[] = [
  { key: 'naam', label: 'Naam klant', get: (c) => c.name },
  { key: 'contact', label: 'Contactpersoon', get: (c) => c.contact },
  { key: 'adres', label: 'Adres', get: (c) => c.address },
  { key: 'postcode', label: 'Postcode', get: (c) => c.postcode },
  { key: 'plaats', label: 'Plaats', get: (c) => c.city },
  { key: 'kvk', label: 'KvK-nummer', get: (c) => c.kvk },
  { key: 'btw', label: 'Btw-nummer', get: (c) => c.vatIdentificationNumber ?? (c as unknown as { btw?: string }).btw ?? '' },
  { key: 'iban', label: 'IBAN', get: (c) => c.iban ?? '' },
  { key: 'bsn', label: 'BSN', get: (c) => c.bsn },
  { key: 'email', label: 'E-mail', get: (c) => c.email },
  { key: 'telefoon', label: 'Telefoon', get: (c) => c.phone },
];

export const fromCustomer = (key: string | undefined, c: Customer | Space | undefined) => (c && key ? CUSTOMER_KEYS.find((k) => k.key === key)?.get(c as Customer) ?? '' : '');

/** "Kenmerk aanslag" → "kenmerk_aanslag" (stabiele id). */
export const slug = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 40) || 'veld';

export const TOKEN = /\{\{([a-z0-9_]+)\}\}/g;
export const tokensIn = (body: string) => [...new Set([...body.matchAll(TOKEN)].map((m) => m[1]))];

/** Controle per type. Referenties zoals Kenmerk en KvK blijven tekst (voorloopnullen blijven staan). */
export function invalid(f: FieldDef, v: string): string {
  const value = (v ?? '').trim();
  if (!value) return f.required ? 'Verplicht veld' : '';
  if (f.type === 'datum' && !/^\d{4}-\d{2}-\d{2}$/.test(value) && !/^\d{1,2}[-/.]\d{1,2}[-/.]\d{4}$/.test(value)) return 'Geen geldige datum';
  if (f.type === 'getal' && !/^-?\d+([.,]\d+)?$/.test(value)) return 'Geen geldig getal';
  if (f.type === 'bedrag' && !/^€?\s?-?[\d.]+(,\d{2})?$/.test(value)) return 'Geen geldig bedrag (bijv. € 1.234,56)';
  return '';
}

/** Weergave per type: datum als 12 maart 2026, bedrag als € 1.234,56. */
export function display(f: FieldDef | undefined, v: string) {
  if (!f || !v) return v;
  if (f.type === 'datum' && /^\d{4}-\d{2}-\d{2}$/.test(v)) return new Date(`${v}T12:00:00`).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });
  if (f.type === 'bedrag' && !v.includes('€')) return `€ ${v}`;
  return v;
}

/** Tekst invullen; ontbrekende velden worden [Naam veld]. */
export function render(body: string, fields: FieldDef[], values: Record<string, string>) {
  return body.replace(TOKEN, (_m, id: string) => {
    const f = fields.find((x) => x.id === id);
    const v = values[id];
    return v ? display(f, v) : `[${f?.name ?? id}]`;
  });
}

/** Voorbeeldsjabloon: reactie op een brief van de Belastingdienst. */
export const EXAMPLE_FIELDS: FieldDef[] = [
  { id: 'klant_naam', name: 'Naam klant', type: 'tekst', source: 'klant', key: 'naam', required: true },
  { id: 'klant_adres', name: 'Adres', type: 'tekst', source: 'klant', key: 'adres', required: false },
  { id: 'klant_postcode', name: 'Postcode', type: 'tekst', source: 'klant', key: 'postcode', required: false },
  { id: 'klant_plaats', name: 'Plaats', type: 'tekst', source: 'klant', key: 'plaats', required: false },
  { id: 'kvk', name: 'KvK-nummer', type: 'tekst', source: 'klant', key: 'kvk', required: false },
  { id: 'kenmerk', name: 'Kenmerk', type: 'tekst', source: 'bijlage', instruction: "De waarde naast 'Kenmerk' of 'Ons kenmerk' bovenaan de brief", required: true },
  { id: 'datum_brief', name: 'Datum brief', type: 'datum', source: 'bijlage', instruction: 'De datum van de brief (dagtekening)', required: true },
  { id: 'bedrag', name: 'Bedrag', type: 'bedrag', source: 'bijlage', instruction: 'Het te betalen bedrag', required: false },
  { id: 'reactie', name: 'Onze reactie', type: 'tekst', source: 'formulier', required: true },
];

export const EXAMPLE_BODY = `{{klant_naam}}
{{klant_adres}}
{{klant_postcode}} {{klant_plaats}}

Belastingdienst

Betreft: reactie op uw brief van {{datum_brief}}
Kenmerk: {{kenmerk}}

Geachte heer/mevrouw,

Namens onze cliënt {{klant_naam}} (KvK {{kvk}}) reageren wij op uw brief van {{datum_brief}} met kenmerk {{kenmerk}}, over een bedrag van {{bedrag}}.

{{reactie}}

Met vriendelijke groet,
`;
