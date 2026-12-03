/**
 * Termijnen voor een betalingsregeling, berekend in code (niet door de AI).
 * Wordt zowel in de app (voorbeeld links) als op de server (brief) gebruikt.
 */

export const eur = (c: number) => '€ ' + (c / 100).toLocaleString('nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const toCents = (v: string) => Math.round(Number(v.replace(/[^\d,]/g, '').replace(',', '.')) * 100);

/** "2026-01-31" of "31-01-2026" → Date */
function parseDate(v: string): Date | null {
  let m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
  m = v.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
  if (m) return new Date(+m[3], +m[2] - 1, +m[1]);
  return null;
}

const fmt = (d: Date) => `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;

/** Zelfde dag n maanden later; valt die dag weg (31 feb) dan de laatste dag van de maand. */
function addMonths(d: Date, n: number) {
  const target = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  return new Date(target.getFullYear(), target.getMonth(), Math.min(d.getDate(), last));
}

export interface Plan {
  n: number;
  per: number;
  last: number;
  eerste?: string;
  laatste?: string;
  /** Regel die letterlijk in de brief komt. */
  text: string;
  amounts: number[];
}

export function plan(bedrag: string | undefined, termijnen: string | undefined, eersteDatum?: string): Plan | null {
  const n = Number(termijnen);
  const cents = toCents(bedrag ?? '');
  if (!Number.isInteger(n) || n < 2 || !cents) return null;
  const per = Math.floor(cents / n);
  const last = cents - per * (n - 1);
  const start = eersteDatum ? parseDate(eersteDatum) : null;
  const eerste = start ? fmt(start) : undefined;
  const laatste = start ? fmt(addMonths(start, n - 1)) : undefined;

  const bedragen = per === last ? `${n} maandelijkse termijnen van ${eur(per)}` : `${n - 1} maandelijkse termijnen van ${eur(per)} en een laatste termijn van ${eur(last)}`;
  const data = eerste ? `, eerste termijn op ${eerste}, laatste termijn op ${laatste}` : '';
  return { n, per, last, eerste, laatste, text: `Betalingsregeling (berekend): ${bedragen}${data}`, amounts: per === last ? [per] : [per, last] };
}
