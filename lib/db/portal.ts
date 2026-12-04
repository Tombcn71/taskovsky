/**
 * Openbare klantlinks (zonder inloggen): documenten aanleveren en beoordelen.
 * Toegang alleen met de lange, willekeurige code uit de link; we geven alleen het minimum terug.
 */
import 'server-only';
import { and, eq } from 'drizzle-orm';
import { db, activity, customers, projects, spaces, tickets } from './index';
import { uid } from '@/app/app/lib/seed';
import type { ChecklistItem, Rating, Ticket } from '@/app/app/lib/types';

async function context(row: typeof tickets.$inferSelect) {
  const [p] = await db.select().from(projects).where(and(eq(projects.orgId, row.orgId), eq(projects.id, row.projectId)));
  const [c] = p?.customerId ? await db.select().from(customers).where(and(eq(customers.orgId, row.orgId), eq(customers.id, p.customerId))) : [];
  const [s] = p ? await db.select().from(spaces).where(and(eq(spaces.orgId, row.orgId), eq(spaces.id, p.spaceId))) : [];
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
    });
  }
  await db.insert(activity).values({ orgId: row.orgId, id: uid(), userId: '', text: `Beoordeling ontvangen (${score}★): ${row.subject}` });
}
