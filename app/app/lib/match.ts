import type { Customer } from './types';

/** Alleen letters en cijfers, in hoofdletters: "8651.17.226.F.01" → "865117226F01". */
const flat = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, '');
const words = (v: string) => ` ${v.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\b(b\.?v\.?|v\.?o\.?f\.?|n\.?v\.?)(?![a-z])/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim()} `;

/**
 * Bij welke klant hoort deze brief? Eerst op nummer (aanslagnummer begint met het RSIN of BSN; btw-nummer, KvK-nummer
 * of IBAN in de tekst), anders op de naam. Bij twijfel (twee klanten even goed) stellen we niets voor.
 */
export function matchCustomer(letter: { reference: string; text: string; subject?: string }, customers: Customer[]): Customer | undefined {
  const reference = flat(letter.reference);
  const body = `${letter.reference} ${letter.subject ?? ''} ${letter.text}`;
  const compact = body.toUpperCase().replace(/(?<=[A-Z0-9])[ .\-](?=[A-Z0-9])/g, '');
  const names = words(body);
  const scored = customers.map((c) => {
    const vat = flat(c.vatIdentificationNumber ?? '');
    const tax = flat(c.vatTaxNumber ?? '');
    const bsn = flat(c.bsn ?? '');
    const rsin = [tax.match(/^(\d{9})B\d{2}$/)?.[1], vat.match(/^NL(\d{9})B\d{2}$/)?.[1], /^\d{9}$/.test(bsn) ? bsn : undefined].filter((x): x is string => Boolean(x));
    const kvk = flat(c.kvk ?? '');
    const iban = flat(c.iban ?? '');
    let score = 0;
    if (rsin.some((n) => reference.startsWith(n))) score = 100;
    else if ((vat.length > 9 && compact.includes(vat)) || (iban.length > 14 && compact.includes(iban))) score = 80;
    else if (kvk.length === 8 && new RegExp(`(?<!\\d)${kvk}(?!\\d)`).test(compact)) score = 60;
    else if (rsin.some((n) => new RegExp(`(?<!\\d)${n}(?!\\d)`).test(compact))) score = 60;
    else if (words(c.name).trim().length >= 5 && names.includes(words(c.name))) score = 40;
    return { c, score };
  });
  const best = Math.max(0, ...scored.map((x) => x.score));
  const top = scored.filter((x) => x.score === best);
  return best > 0 && top.length === 1 ? top[0].c : undefined;
}
