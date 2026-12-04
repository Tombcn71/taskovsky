import type { Customer, Quote, Space } from './types';

/** Volgend offertenummer: OFF-2026-001, OFF-2026-002, … */
export function nextNumber(quotes: Quote[]) {
  const year = new Date().getFullYear();
  const n = quotes.filter((q) => q.number.startsWith(`OFF-${year}-`)).length + 1;
  return `OFF-${year}-${String(n).padStart(3, '0')}`;
}

export function newQuote(id: string, spaceId: string, customerId: string, kind: Quote['kind'], quotes: Quote[]): Quote {
  const valid = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  return {
    id,
    spaceId,
    customerId,
    kind,
    number: nextNumber(quotes),
    title: kind === 'abonnement' ? 'Abonnement administratie' : 'Eenmalige opdracht',
    status: 'concept',
    createdAt: new Date().toISOString(),
    validUntil: valid,
    intro: '',
    monthlyPrice: kind === 'abonnement' ? '€ 100,00' : '',
    included: kind === 'abonnement' ? ['Btw-aangiften', 'Jaarrapport', 'IB-aangifte', 'Toegang tot het klantportaal'] : [],
    bookingLimit: kind === 'abonnement' ? '400' : '',
    adviceHours: kind === 'abonnement' ? '2' : '',
    advicePeriod: 'jaar',
    rates: kind === 'abonnement' ? [{ service: 'Extra boekingen', unit: 'eenheid', price: '€ 17,50', unitLabel: 'per begonnen groep van 10 boekingen' }] : [],
    scope: '',
    price: kind === 'eenmalig' ? '€ 0,00' : '',
    executionDate: '',
  };
}

/** Wat er bij het versturen wordt vastgelegd (de meegestuurde versie). */
export function snapshot(q: Quote, customer: Customer | undefined, space: Space | undefined): NonNullable<Quote['sent']> {
  const { sent: _s, signature: _g, token: _t, status: _st, ...data } = q;
  return {
    ...data,
    termsName: space?.terms?.name,
    terms: space?.terms,
    customerSnapshot: customer,
    org: space ? { name: space.name, address: space.address, postcode: space.postcode, city: space.city, kvk: space.kvk, email: space.email, phone: space.phone, logo: space.logo } : undefined,
  };
}

/** Bestandsnaam van de bijlage. */
export const quoteFileName = (q: Pick<Quote, 'number' | 'title'>, customerName = '') =>
  `${q.number} ${q.title}${customerName ? ` – ${customerName}` : ''}.pdf`.replace(/[\\/:*?"<>|]/g, '');
