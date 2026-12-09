import 'server-only';
import { and, eq, inArray } from 'drizzle-orm';
import { activity, customers, db, spaces } from './db';
import { resend } from './resend-inbound';
import { ticketAddress, uid } from '@/app/app/lib/seed';

const newToken = () => Array.from(crypto.getRandomValues(new Uint8Array(18)), (b) => b.toString(36).padStart(2, '0')).join('').slice(0, 28);
const MAX = 500;

export interface MailingResult {
  sent: number;
  noEmail: string[];
  optedOut: string[];
}

/** Eén mail aan alle gekozen klanten, elk apart (met de eigen naam), met een afmeldlink. Klanten zonder adres of die zich hebben afgemeld krijgen niets. */
export async function sendMailing(tenant: string, ids: string[], subject: string, text: string, origin: string): Promise<MailingResult> {
  if (ids.length > MAX) throw new Error(`Maximaal ${MAX} klanten per keer.`);
  const rows = await db.select().from(customers).where(and(eq(customers.orgId, tenant), inArray(customers.id, ids)));
  const sps = await db.select().from(spaces).where(eq(spaces.orgId, tenant));
  const result: MailingResult = { sent: 0, noEmail: [], optedOut: [] };
  const batch: { from: string; to: string[]; replyTo: string; subject: string; text: string; headers: Record<string, string> }[] = [];

  for (const c of rows) {
    if (c.mailingOptOut) {
      result.optedOut.push(c.name);
      continue;
    }
    if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(c.email)) {
      result.noEmail.push(c.name);
      continue;
    }
    const space = sps.find((s) => s.id === c.spaceId);
    if (!space) continue;
    let token = c.portalToken;
    if (!token) {
      token = newToken();
      await db.update(customers).set({ portalToken: token }).where(and(eq(customers.orgId, tenant), eq(customers.id, c.id)));
    }
    const link = `${origin}/afmelden/${token}`;
    const address = ticketAddress(space.name);
    const name = c.contact || c.name;
    batch.push({
      // afzender is een apart adres, zodat klachten over mailings de gewone ticketmails niet raken; antwoorden komen als ticket binnen
      from: `${space.name.replace(/["<>\r\n]/g, '')} <nieuws@tickets.taskovsky.com>`,
      to: [c.email],
      replyTo: address,
      subject,
      text: `${text.replace(/\{naam\}/gi, name).trim()}\n\n--\n${space.name}\nNiet meer ontvangen? Afmelden: ${link}`,
      headers: { 'List-Unsubscribe': `<${link}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
    });
  }

  for (let i = 0; i < batch.length; i += 100) {
    const part = batch.slice(i, i + 100);
    const res = await resend().batch.send(part);
    if (res.error) throw new Error('Versturen is niet gelukt.');
    result.sent += part.length;
  }
  if (result.sent) await db.insert(activity).values({ orgId: tenant, id: uid(), userId: '', text: `Mailing verstuurd aan ${result.sent} klanten: ${subject}` });
  return result;
}
