/**
 * Openbare klantlinks (zonder inloggen): documenten aanleveren en beoordelen.
 * Toegang alleen met de lange, willekeurige code uit de link; we geven alleen het minimum terug.
 */
import 'server-only';
import { and, eq } from 'drizzle-orm';
import { db, activity, agreements, customers, projects, quotes, spaces, tickets } from './index';
import { uid } from '@/app/app/lib/seed';
import type { ChecklistItem, Quote, QuoteSignature, Rating, Ticket } from '@/app/app/lib/types';

async function context(row: typeof tickets.$inferSelect) {
  const [p] = await db.select().from(projects).where(and(eq(projects.orgId, row.orgId), eq(projects.id, row.projectId)));
  const customerId = (row.extra as Partial<Ticket> | null)?.customerId ?? p?.customerId;
  const [c] = customerId ? await db.select().from(customers).where(and(eq(customers.orgId, row.orgId), eq(customers.id, customerId))) : [];
  const spaceId = p?.spaceId ?? c?.spaceId;
  const [s] = spaceId ? await db.select().from(spaces).where(and(eq(spaces.orgId, row.orgId), eq(spaces.id, spaceId))) : [];
  return { org: s?.name ?? 'taskovsky', lang: c?.language ?? 'pl', customer: c?.contact || c?.name || '' };
}

const extraOf = (row: typeof tickets.$inferSelect) => (row.extra as Partial<Ticket> | null) ?? {};

export async function getRequest(token: string) {
  const [row] = await db.select().from(tickets).where(eq(tickets.requestToken, token));
  if (!row) return null;
  const items = extraOf(row).checklist ?? [];
  return {
    subject: row.subject,
    ...(await context(row)),
    items: items.map((i) => ({ id: i.id, label: i.label, uploaded: Boolean(i.file), fileName: i.file?.name ?? '' })),
  };
}

export async function uploadRequestItem(token: string, itemId: string, file: { name: string; mediaType: string; data: string }) {
  const [row] = await db.select().from(tickets).where(eq(tickets.requestToken, token));
  if (!row) throw new Error('Link niet gevonden.');
  const extra = extraOf(row);
  const items: ChecklistItem[] = extra.checklist ?? [];
  if (!items.some((i) => i.id === itemId)) throw new Error('Onbekend document.');
  const next = items.map((i) => (i.id === itemId ? { ...i, file, uploadedAt: new Date().toISOString() } : i));
  await db
    .update(tickets)
    .set({ extra: { ...extra, checklist: next } })
    .where(and(eq(tickets.orgId, row.orgId), eq(tickets.id, row.id)));
  // alles binnen: melding voor de medewerker in de activiteit
  if (next.every((i) => i.file)) {
    await db.insert(activity).values({ orgId: row.orgId, id: uid(), userId: '', text: `Documenten klaar voor controle: ${row.subject}` });
  }
  return next.every((i) => i.file);
}

export async function getRating(token: string) {
  const [row] = await db.select().from(tickets).where(eq(tickets.ratingToken, token));
  if (!row) return null;
  const extra = extraOf(row);
  return { subject: row.subject, ...(await context(row)), type: extra.type ?? 'overig', done: Boolean(extra.rating) };
}

/** Beoordeling opslaan; bij 1–3 sterren: ticket markeren en een contacttaak maken (punt 6). */
export async function saveRating(token: string, r: Omit<Rating, 'at'>) {
  const [row] = await db.select().from(tickets).where(eq(tickets.ratingToken, token));
  if (!row) throw new Error('not_found');
  const extra = extraOf(row);
  if (extra.rating) throw new Error('already');
  const score = Math.round(r.score);
  if (!(score >= 1 && score <= 5)) throw new Error('error');
  if (score <= 3 && !r.comment?.trim()) throw new Error('comment_required');
  const clamp = (v?: number) => (v && v >= 1 && v <= 5 ? Math.round(v) : undefined);
  const rating: Rating = { score, speed: clamp(r.speed), quality: clamp(r.quality), communication: clamp(r.communication), comment: r.comment?.trim().slice(0, 2000) || undefined, at: new Date().toISOString() };
  const attention = score <= 3;
  await db
    .update(tickets)
    .set({ extra: { ...extra, rating, attention } })
    .where(and(eq(tickets.orgId, row.orgId), eq(tickets.id, row.id)));
  if (attention) {
    const { tasks } = await import('./index');
    await db.insert(tasks).values({
      orgId: row.orgId,
      id: uid(),
      projectId: row.projectId,
      title: `Neem contact op met de klant (${score}★): ${row.subject}`,
      status: 'todo',
      assigneeId: extra.assigneeId ?? '',
      deadline: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
      ticketId: row.id,
      note: rating.comment ?? null,
      customerId: extra.customerId ?? null,
    });
  }
  await db.insert(activity).values({ orgId: row.orgId, id: uid(), userId: '', text: `Beoordeling ontvangen (${score}★): ${row.subject}` });
}

/* ---------- offertes en klantportaal (punt 7, 8 en 9) ---------- */


export async function getQuote(token: string) {
  const [row] = await db.select().from(quotes).where(eq(quotes.token, token));
  if (!row) return null;
  const q = row.data as Quote;
  if (!q.sent) return null;
  const { terms, ...sent } = q.sent;
  return { status: row.status, sent, signature: q.signature, acceptedAt: q.acceptedAt, lang: q.sent.customerSnapshot?.language ?? 'pl', hasTerms: Boolean(terms) };
}

export async function getQuoteTerms(token: string) {
  const [row] = await db.select().from(quotes).where(eq(quotes.token, token));
  return ((row?.data as Quote | undefined)?.sent?.terms) ?? null;
}

/** Klant accepteert en tekent; de overeenkomst komt op de klantkaart (punt 8 en 9). */
export async function signQuote(token: string, s: Omit<QuoteSignature, 'at'> & { accepted?: boolean }, ip?: string) {
  const [row] = await db.select().from(quotes).where(eq(quotes.token, token));
  if (!row) throw new Error('not_found');
  if (row.status === 'geaccepteerd') throw new Error('already');
  const name = s.name?.trim().slice(0, 120);
  const email = s.email?.trim().slice(0, 200);
  if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('details');
  if (!s.accepted) throw new Error('accept');
  // akkoord met een vinkje en de getypte naam (geen tekening nodig)
  const signature: QuoteSignature = { name, email, typed: name, at: new Date().toISOString(), timezone: String(s.timezone || 'Europe/Amsterdam').slice(0, 60), ip: ip?.slice(0, 64) };
  const q = row.data as Quote;
  const acceptedAt = signature.at;
  await db
    .update(quotes)
    .set({ status: 'geaccepteerd', data: { ...q, status: 'geaccepteerd', signature, acceptedAt } })
    .where(and(eq(quotes.orgId, row.orgId), eq(quotes.id, row.id)));
  await db.insert(agreements).values({
    orgId: row.orgId,
    id: uid(),
    customerId: row.customerId,
    group: 'kantoor',
    type: q.kind === 'abonnement' ? 'abonnement' : 'opdracht',
    title: `${q.number} ${q.title}`,
    subject: '',
    signedAt: acceptedAt.slice(0, 10),
    quoteId: row.id,
  });
  await db.insert(activity).values({ orgId: row.orgId, id: uid(), userId: '', text: `Offerte geaccepteerd en ondertekend: ${q.number}` });
}

export async function getPortal(token: string) {
  const [c] = await db.select().from(customers).where(eq(customers.portalToken, token));
  if (!c) return null;
  const [s] = await db.select().from(spaces).where(and(eq(spaces.orgId, c.orgId), eq(spaces.id, c.spaceId)));
  const qs = await db.select().from(quotes).where(and(eq(quotes.orgId, c.orgId), eq(quotes.customerId, c.id)));
  const ag = await db.select().from(agreements).where(and(eq(agreements.orgId, c.orgId), eq(agreements.customerId, c.id)));
  const tokenOf = (quoteId: string | null) => qs.find((q) => q.id === quoteId)?.token ?? null;
  return {
    customer: c.name,
    org: s?.name ?? '',
    lang: c.language,
    quotes: qs
      .filter((q) => q.status !== 'concept' && q.token)
      .map((q) => ({ number: (q.data as Quote).number, title: (q.data as Quote).title, status: q.status, token: q.token, date: (q.data as Quote).sentAt ?? '' })),
    // arbeidsovereenkomsten horen bij personeel en staan niet in het portaal
    agreements: ag
      .filter((a) => a.type !== 'arbeid')
      .map((a) => ({ id: a.id, group: a.group, type: a.type, title: a.title, subject: a.subject, signedAt: a.signedAt, file: Boolean(a.fileData), quoteToken: tokenOf(a.quoteId) })),
  };
}

export async function getPortalFile(token: string, agreementId: string) {
  const [c] = await db.select().from(customers).where(eq(customers.portalToken, token));
  if (!c) return null;
  const [a] = await db.select().from(agreements).where(and(eq(agreements.orgId, c.orgId), eq(agreements.customerId, c.id), eq(agreements.id, agreementId)));
  if (!a?.fileData || a.type === 'arbeid') return null;
  return { name: a.fileName ?? 'document.pdf', mediaType: a.fileType ?? 'application/pdf', data: a.fileData };
}
