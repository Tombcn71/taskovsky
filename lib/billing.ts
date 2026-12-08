/**
 * Abonnementen via Mollie. Alle Mollie-aanroepen staan in dit bestand;
 * overstappen naar een andere betaaldienst = alleen dit bestand vervangen.
 *
 * Werking:
 *  1. Eerste betaling (sequenceType "first") geeft een machtiging (mandaat) voor automatische incasso.
 *     In de proefperiode is dat € 0,01 ter controle; daarna de eerste periode.
 *  2. Is die betaald, dan maken we een Mollie-abonnement dat elke maand/elk jaar incasseert.
 *  3. Mollie meldt elke betaling (webhook, alleen het id); wij halen de status zelf op.
 */
import 'server-only';
import createMollieClient, { SequenceType, type Payment } from '@mollie/api-client';
import { and, eq, gte, sql } from 'drizzle-orm';
import { db, documents, letters, members, workspaces } from './db';
import { PLANS, TRIAL_DAYS, amountInclVat, planById, type BillingState, type BillingStatus, type Interval, type PlanId } from './plans';

const mollie = () => {
  if (!process.env.MOLLIE_API_KEY) throw new Error('MOLLIE_API_KEY ontbreekt');
  return createMollieClient({ apiKey: process.env.MOLLIE_API_KEY });
};

const DAY = 86400000;
const iso = (d: Date) => d.toISOString().slice(0, 10);
const addInterval = (d: Date, interval: Interval) => {
  const n = new Date(d);
  if (interval === 'year') n.setFullYear(n.getFullYear() + 1);
  else n.setMonth(n.getMonth() + 1);
  return n;
};
const mollieInterval = (i: Interval) => (i === 'year' ? '12 months' : '1 month');
const description = (plan: string, interval: Interval) => `taskovsky ${planById(plan).name} (${interval === 'year' ? 'per jaar' : 'per maand'})`;

/** Mollie kan localhost niet bereiken: dan geen webhook (de app controleert na terugkomst zelf). */
function webhookUrl(origin: string) {
  return /localhost|127\.0\.0\.1/.test(origin) ? undefined : `${origin}/api/billing/webhook`;
}

async function isOwner(tenant: string, clerkUserId: string) {
  const [m] = await db
    .select({ role: members.role })
    .from(members)
    .where(and(eq(members.orgId, tenant), eq(members.clerkUserId, clerkUserId)));
  return m?.role === 'eigenaar';
}

/** Aantal AI-documenten (brieven en contracten) deze maand. */
async function docsThisMonth(tenant: string) {
  const start = new Date();
  start.setDate(1);
  start.setHours(0, 0, 0, 0);
  const [d] = await db.select({ n: sql<number>`count(*)::int` }).from(documents).where(and(eq(documents.orgId, tenant), gte(documents.createdAt, start)));
  const [l] = await db.select({ n: sql<number>`count(*)::int` }).from(letters).where(and(eq(letters.orgId, tenant), gte(letters.createdAt, start)));
  return (d?.n ?? 0) + (l?.n ?? 0);
}

/** E-mailadressen (instelling OWNER_EMAILS, met komma's) van wie het kantoor altijd gratis en zonder limieten werkt. */
const freeEmails = () => (process.env.OWNER_EMAILS ?? '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);

async function isFree(tenant: string) {
  const list = freeEmails();
  if (!list.length) return false;
  const owners = await db.select({ email: members.email }).from(members).where(and(eq(members.orgId, tenant), eq(members.role, 'eigenaar')));
  return owners.some((o) => list.includes(o.email.toLowerCase()));
}

export async function getBilling(tenant: string, clerkUserId: string): Promise<BillingState | null> {
  const [w] = await db.select().from(workspaces).where(eq(workspaces.id, tenant));
  if (!w) return null;
  // oudere kantoren zonder einddatum: proefperiode vanaf het aanmaken
  const trialEndsAt = w.trialEndsAt ?? new Date(w.createdAt.getTime() + TRIAL_DAYS * DAY);
  const now = Date.now();
  let status = w.status as BillingStatus;
  if (status === 'trial' && trialEndsAt.getTime() < now) status = 'expired';
  const active =
    status === 'trial' || status === 'active' || status === 'past_due' || (status === 'canceled' && !!w.currentPeriodEnd && w.currentPeriodEnd.getTime() > now);
  const plan = planById(w.plan);
  const free = await isFree(tenant);
  return {
    plan: plan.id,
    interval: w.interval as Interval,
    status: free ? 'free' : status,
    trialEndsAt: trialEndsAt.toISOString(),
    currentPeriodEnd: w.currentPeriodEnd?.toISOString() ?? null,
    active: free || active,
    isOwner: await isOwner(tenant, clerkUserId),
    spacesLimit: free ? 1000 : plan.spaces,
    docsLimit: free ? 1_000_000 : plan.docs,
    docsUsed: await docsThisMonth(tenant),
  };
}

/** Mag dit kantoor nu een AI-document laten maken? Zo niet: de reden. */
export async function aiAllowed(tenant: string, clerkUserId: string): Promise<string | null> {
  const b = await getBilling(tenant, clerkUserId);
  if (!b) return null; // nog geen kantoor: geen limiet
  if (!b.active) return 'Je proefperiode of abonnement is afgelopen. Kies een pakket onder Abonnement.';
  if (b.docsUsed >= b.docsLimit) return `Je hebt deze maand al ${b.docsLimit} AI-documenten gemaakt (limiet van je pakket). Kies een groter pakket onder Abonnement.`;
  return null;
}

/** Voor de AI-functies die niet meetellen voor de documentlimiet: alleen controleren of het abonnement actief is. */
export async function aiActive(tenant: string, clerkUserId: string): Promise<string | null> {
  const b = await getBilling(tenant, clerkUserId);
  if (!b) return null;
  return b.active ? null : 'Je proefperiode of abonnement is afgelopen. Kies een pakket onder Abonnement.';
}

/** Start de betaling voor een pakket; geeft de betaalpagina van Mollie terug. */
export async function startCheckout(tenant: string, clerkUserId: string, email: string, plan: PlanId, interval: Interval, origin: string) {
  if (!(await isOwner(tenant, clerkUserId))) throw new Error('Alleen de eigenaar kan het abonnement wijzigen.');
  if (!PLANS.some((p) => p.id === plan)) throw new Error('Onbekend pakket.');
  const [w] = await db.select().from(workspaces).where(eq(workspaces.id, tenant));
  if (!w) throw new Error('Kantoor niet gevonden.');
  const m = mollie();

  let customerId = w.mollieCustomerId;
  if (!customerId) {
    const c = await m.customers.create({ name: w.name, email: email || undefined, metadata: { tenant } });
    customerId = c.id;
  }

  const trialEndsAt = w.trialEndsAt ?? new Date(w.createdAt.getTime() + TRIAL_DAYS * DAY);
  const inTrial = w.status === 'trial' && trialEndsAt.getTime() > Date.now();
  const payment = await m.payments.create({
    customerId,
    sequenceType: SequenceType.first,
    amount: { currency: 'EUR', value: inTrial ? '0.01' : amountInclVat(plan, interval) },
    description: inTrial ? `${description(plan, interval)} – machtiging` : description(plan, interval),
    redirectUrl: `${origin}/app/abonnement?terug=1`,
    webhookUrl: webhookUrl(origin),
    metadata: { tenant, plan, interval, kind: 'first', origin },
  });

  await db.update(workspaces).set({ mollieCustomerId: customerId, pendingPaymentId: payment.id }).where(eq(workspaces.id, tenant));
  const url = payment.getCheckoutUrl();
  if (!url) throw new Error('Geen betaalpagina ontvangen van Mollie.');
  return url;
}

/** Verwerkt een betaling (vanuit de webhook of na terugkomst). Veilig om vaker aan te roepen. */
export async function processPayment(paymentId: string) {
  const m = mollie();
  const p: Payment = await m.payments.get(paymentId);
  const meta = (p.metadata ?? {}) as { tenant?: string; plan?: PlanId; interval?: Interval; kind?: string; origin?: string };

  // eerste betaling: abonnement starten
  if (meta.kind === 'first' && meta.tenant) {
    const tenant = meta.tenant;
    const [w] = await db.select().from(workspaces).where(eq(workspaces.id, tenant));
    if (!w) return;
    if (p.status !== 'paid') {
      if (w.pendingPaymentId === p.id && ['failed', 'canceled', 'expired'].includes(p.status)) {
        await db.update(workspaces).set({ pendingPaymentId: null }).where(eq(workspaces.id, tenant));
      }
      return;
    }
    if (w.pendingPaymentId !== p.id && w.status === 'active') return; // al verwerkt

    const plan = meta.plan ?? 'pro';
    const interval = meta.interval ?? 'month';
    const trialEndsAt = w.trialEndsAt ?? new Date(w.createdAt.getTime() + TRIAL_DAYS * DAY);
    const inTrial = p.amount.value === '0.01';
    // in de proefperiode start de eerste incasso aan het eind ervan; anders na de betaalde periode
    const start = inTrial ? new Date(Math.max(trialEndsAt.getTime(), Date.now() + DAY)) : addInterval(new Date(), interval);

    // bestaand abonnement vervangen (bijv. ander pakket)
    if (w.mollieSubscriptionId && w.mollieCustomerId) {
      await m.customerSubscriptions.cancel(w.mollieSubscriptionId, { customerId: w.mollieCustomerId }).catch(() => {});
    }
    const sub = await m.customerSubscriptions.create({
      customerId: p.customerId!,
      mandateId: p.mandateId ?? undefined,
      amount: { currency: 'EUR', value: amountInclVat(plan, interval) },
      interval: mollieInterval(interval),
      startDate: iso(start),
      description: description(plan, interval),
      webhookUrl: meta.origin ? webhookUrl(meta.origin) : undefined,
      metadata: { tenant, plan, interval, kind: 'recurring' },
    });

    await db
      .update(workspaces)
      .set({ plan, interval, status: 'active', mollieSubscriptionId: sub.id, pendingPaymentId: null, currentPeriodEnd: start })
      .where(eq(workspaces.id, tenant));
    return;
  }

  // terugkerende betaling van een abonnement
  if (p.subscriptionId) {
    const [w] = await db.select().from(workspaces).where(eq(workspaces.mollieSubscriptionId, p.subscriptionId));
    if (!w) return;
    if (p.status === 'paid') {
      await db
        .update(workspaces)
        .set({ status: w.status === 'canceled' ? 'canceled' : 'active', currentPeriodEnd: addInterval(new Date(), w.interval as Interval) })
        .where(eq(workspaces.id, w.id));
    } else if (['failed', 'expired'].includes(p.status) && w.status !== 'canceled') {
      await db.update(workspaces).set({ status: 'past_due' }).where(eq(workspaces.id, w.id));
    }
  }
}

/** Na terugkomst van de betaalpagina: openstaande betaling controleren (werkt ook zonder webhook). */
export async function refreshPending(tenant: string) {
  const [w] = await db.select().from(workspaces).where(eq(workspaces.id, tenant));
  if (w?.pendingPaymentId) await processPayment(w.pendingPaymentId);
}

/** Opzeggen: geen nieuwe incasso's meer; toegang tot het einde van de betaalde periode. */
export async function cancelSubscription(tenant: string, clerkUserId: string) {
  if (!(await isOwner(tenant, clerkUserId))) throw new Error('Alleen de eigenaar kan het abonnement opzeggen.');
  const [w] = await db.select().from(workspaces).where(eq(workspaces.id, tenant));
  if (!w?.mollieSubscriptionId || !w.mollieCustomerId) throw new Error('Er is geen actief abonnement.');
  await mollie().customerSubscriptions.cancel(w.mollieSubscriptionId, { customerId: w.mollieCustomerId });
  await db.update(workspaces).set({ status: 'canceled', mollieSubscriptionId: null }).where(eq(workspaces.id, tenant));
}

/** Ander pakket of andere termijn bij een lopend abonnement: bedrag aanpassen, geen nieuwe betaling nodig. */
export async function changePlan(tenant: string, clerkUserId: string, plan: PlanId, interval: Interval) {
  if (!(await isOwner(tenant, clerkUserId))) throw new Error('Alleen de eigenaar kan het abonnement wijzigen.');
  const [w] = await db.select().from(workspaces).where(eq(workspaces.id, tenant));
  if (!w?.mollieSubscriptionId || !w.mollieCustomerId || w.status !== 'active') return false;
  await mollie().customerSubscriptions.update(w.mollieSubscriptionId, {
    customerId: w.mollieCustomerId,
    amount: { currency: 'EUR', value: amountInclVat(plan, interval) },
    interval: mollieInterval(interval),
    description: description(plan, interval),
  });
  await db.update(workspaces).set({ plan, interval }).where(eq(workspaces.id, tenant));
  return true;
}
