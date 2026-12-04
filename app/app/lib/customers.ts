import type { CustomerLang } from './types';

/** Talen voor klantberichten; Pools is de standaard (punt 4). */
export const CUSTOMER_LANGS: { code: CustomerLang; label: string }[] = [
  { code: 'pl', label: 'Pools' },
  { code: 'en', label: 'Engels' },
  { code: 'nl', label: 'Nederlands' },
  { code: 'sk', label: 'Slowaaks' },
  { code: 'uk', label: 'Oekraïens' },
  { code: 'ro', label: 'Roemeens' },
  { code: 'es', label: 'Spaans' },
  { code: 'ru', label: 'Russisch' },
];

export const langLabel = (code: string) => CUSTOMER_LANGS.find((l) => l.code === code)?.label ?? code;

/** Soorten overeenkomsten op de klantkaart (punt 9). */
export const AGREEMENT_TYPES = {
  kantoor: ['abonnement', 'opdracht', 'aanvulling'],
  overig: ['lease', 'krediet', 'verzekering', 'arbeid', 'overig'],
} as const;

export const AGREEMENT_LABELS: Record<string, string> = {
  abonnement: 'Abonnement',
  opdracht: 'Eenmalige opdracht',
  aanvulling: 'Aanvulling',
  lease: 'Leaseovereenkomst',
  krediet: 'Kredietovereenkomst',
  verzekering: 'Verzekering',
  arbeid: 'Arbeidsovereenkomst',
  overig: 'Overig',
};
