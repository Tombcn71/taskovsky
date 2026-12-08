/** Pakketten van taskovsky (prijzen excl. btw). Eén bron voor de homepage, de app en Mollie. */
export const VAT = 0.21;
export const TRIAL_DAYS = 14;

export const PLANS = [
  { id: 'basis', name: 'Basis', spaces: 1, docs: 50, month: 29, year: 290 },
  { id: 'pro', name: 'Pro', spaces: 3, docs: 200, month: 59, year: 590, popular: true },
  { id: 'kantoor', name: 'Kantoor', spaces: 10, docs: 1000, month: 119, year: 1190 },
] as const;

export type PlanId = (typeof PLANS)[number]['id'];
export type Interval = 'month' | 'year';
export type BillingStatus = 'trial' | 'active' | 'canceled' | 'past_due' | 'expired' | 'free';

export const planById = (id: string) => PLANS.find((p) => p.id === id) ?? PLANS[1];

/** Bedrag incl. btw in euro's, als tekst voor Mollie ("71.39"). */
export const amountInclVat = (id: string, interval: Interval) => {
  const p = planById(id);
  return ((interval === 'year' ? p.year : p.month) * (1 + VAT)).toFixed(2);
};

/** Wat de app over het abonnement van het kantoor weet. */
export interface BillingState {
  plan: PlanId;
  interval: Interval;
  status: BillingStatus;
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
  /** Mag het kantoor de app gebruiken (proefperiode, actief, of opgezegd maar nog betaald)? */
  active: boolean;
  isOwner: boolean;
  spacesLimit: number;
  docsLimit: number;
  docsUsed: number;
}
