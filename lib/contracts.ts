/**
 * Contracten: formuliervelden per soort en de berekeningen (in code, niet door de AI).
 * Gedeeld door de app (formulier en voorbeeld) en de server (brief opstellen).
 */
import { eur, toCents } from './termijnen';

export type ContractType = 'partner' | 'rc' | 'lening';

export interface Field {
  key: string;
  label: string;
  type?: 'text' | 'date' | 'number' | 'select' | 'textarea';
  options?: string[];
  placeholder?: string;
}

const PARTY: Field[] = [
  { key: 'party_name', label: 'Naam andere partij' },
  { key: 'party_address', label: 'Adres andere partij' },
  { key: 'party_postcode_city', label: 'Postcode en plaats andere partij' },
];

export const CONTRACT_FIELDS: Record<ContractType, Field[]> = {
  partner: [
    { key: 'party_name', label: 'Naam partner' },
    { key: 'party_address', label: 'Adres partner' },
    { key: 'party_postcode_city', label: 'Postcode en plaats partner' },
    { key: 'start', label: 'Ingangsdatum', type: 'date' },
    { key: 'hours', label: 'Uren per week', type: 'number' },
    { key: 'work', label: 'Werkzaamheden', type: 'textarea', placeholder: 'Bijv. administratie, klantcontact, inkoop' },
    { key: 'amount', label: 'Vergoeding per jaar', placeholder: '€ 6.000,00' },
  ],
  rc: [
    ...PARTY,
    { key: 'start', label: 'Ingangsdatum', type: 'date' },
    { key: 'amount', label: 'Maximaal saldo', placeholder: '€ 50.000,00' },
    { key: 'rate', label: 'Rente per jaar (%)', type: 'number', placeholder: '4' },
    { key: 'notice', label: 'Opzegtermijn (maanden)', type: 'number', placeholder: '3' },
    { key: 'security', label: 'Zekerheden', placeholder: 'Geen' },
  ],
  lening: [
    { key: 'role', label: 'Het bedrijf is', type: 'select', options: ['geldgever', 'geldnemer'] },
    ...PARTY,
    { key: 'start', label: 'Ingangsdatum', type: 'date' },
    { key: 'amount', label: 'Hoofdsom', placeholder: '€ 25.000,00' },
    { key: 'rate', label: 'Rente per jaar (%)', type: 'number', placeholder: '5' },
    { key: 'months', label: 'Looptijd (maanden)', type: 'number', placeholder: '60' },
    { key: 'repayment', label: 'Aflossing', type: 'select', options: ['annuïtair', 'lineair', 'aflossingsvrij'] },
    { key: 'security', label: 'Zekerheden', placeholder: 'Geen' },
  ],
};

const pct = (v: string) => Number(String(v).replace(',', '.'));

/** Berekende regels die letterlijk in het contract komen, plus de toegestane bedragen voor de controle. */
export function contractCalc(type: ContractType, f: Record<string, string>): { lines: string[]; amounts: number[] } {
  const amount = toCents(f.amount ?? '');
  const lines: string[] = [];
  const amounts: number[] = amount ? [amount] : [];

  if (type === 'partner' && amount) {
    const month = Math.round(amount / 12);
    amounts.push(month);
    lines.push(`Vergoeding (berekend): ${eur(amount)} per jaar, dat is ${eur(month)} per maand`);
  }

  if (type === 'rc' && amount && pct(f.rate) > 0) {
    const year = Math.round((amount * pct(f.rate)) / 100);
    amounts.push(year);
    lines.push(`Rente (berekend): ${f.rate}% per jaar; bij het maximale saldo van ${eur(amount)} is dat ${eur(year)} per jaar`);
  }

  if (type === 'lening' && amount) {
    const n = Number(f.months);
    const r = pct(f.rate) / 100 / 12;
    if (f.repayment === 'aflossingsvrij') {
      const m = Math.round(amount * r);
      if (m) {
        amounts.push(m);
        lines.push(`Rente (berekend): ${eur(m)} per maand; de hoofdsom van ${eur(amount)} wordt aan het einde van de looptijd in één keer afgelost`);
      }
    } else if (n > 0 && f.repayment === 'lineair') {
      const principal = Math.round(amount / n);
      const first = principal + Math.round(amount * r);
      amounts.push(principal, first);
      lines.push(`Aflossing (berekend): lineair, ${eur(principal)} aflossing per maand plus rente over het openstaande bedrag; eerste maandtermijn ${eur(first)}`);
    } else if (n > 0) {
      const m = r > 0 ? Math.round((amount * r) / (1 - Math.pow(1 + r, -n))) : Math.round(amount / n);
      const total = m * n - amount;
      amounts.push(m);
      if (total > 0) amounts.push(total);
      lines.push(`Aflossing (berekend): annuïtair, ${n} maandtermijnen van ${eur(m)}${total > 0 ? `; totale rente ${eur(total)}` : ''}`);
    }
  }
  return { lines, amounts };
}
