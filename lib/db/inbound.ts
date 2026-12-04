/**
 * Mail naar een ticketadres wordt automatisch een ticket (of een reactie op een bestaand ticket).
 * Werking:
 *  - ticketadres = <kantoor>@tickets.taskovsky.com; de naam voor de @ bepaalt de space
 *  - bekend afzenderadres (of bedrijfsdomein) = die klant; onbekend = de app maakt zelf een nieuwe klant aan
 *  - antwoord op een eerdere mail (In-Reply-To/References) komt bij hetzelfde ticket
 *  - dezelfde mail wordt nooit twee keer verwerkt
 */
import 'server-only';
import { and, eq, sql } from 'drizzle-orm';
import { db, activity, customers, spaces, tickets } from './index';
import { ticketAddress, uid } from '@/app/app/lib/seed';
import type { Attachment, Ticket } from '@/app/app/lib/types';

export interface InboundMail {
  /** Uniek id van de mail (Resend email_id), voor het voorkomen van dubbelen. */
  id: string;
  from: string; // "Naam <adres@x.nl>" of alleen adres
  to: string[];
  subject: string;
  text: string;
  messageId?: string;
  inReplyTo?: string;
  references?: string[];
  attachments: Attachment[];
}

/** Mailadressen waarbij het domein niets zegt over de klant. */
const FREE = new Set(['gmail.com', 'googlemail.com', 'outlook.com', 'hotmail.com', 'live.com', 'yahoo.com', 'icloud.com', 'proton.me', 'protonmail.com', 'wp.pl', 'o2.pl', 'interia.pl', 'onet.pl', 'ziggo.nl', 'kpnmail.nl', 'planet.nl', 'xs4all.nl']);

export function parseAddress(v: string) {
  const m = v.match(/^\s*"?([^"<]*?)"?\s*<([^>]+)>\s*$/);
  const email = (m ? m[2] : v).trim().toLowerCase();
  const name = (m ? m[1] : '').trim();
  return { email, name, domain: email.split('@')[1] ?? '' };
}

/** Kerntekst van een mail: citaten en handtekening weglaten voor reacties. */
export function cleanText(text: string) {
  const lines = text.replace(/\r/g, '').split('\n');
  const cut = lines.findIndex((l) => /^(>|On .+ wrote:|Op .+ schreef|W dniu .+ napisał|-----Original Message-----|Van:|From:)/i.test(l.trim()));
  return (cut > 0 ? lines.slice(0, cut) : lines).join('\n').trim().slice(0, 20000);
}

export async function ingestMail(mail: InboundMail): Promise<{ status: 'created' | 'reply' | 'duplicate' | 'no-space'; ticketId?: string; newCustomer?: boolean }> {
  // dubbele mail?
  const [dup] = await db.select({ id: tickets.id }).from(tickets).where(sql`${tickets.extra} -> 'emailIds' ? ${mail.id}`).limit(1);
  if (dup) return { status: 'duplicate', ticketId: dup.id };

  // welke space: ticketadres van een van de ontvangers
  const wanted = mail.to.map((a) => parseAddress(a).email);
  const all = await db.select().from(spaces);
  const space = all.find((s) => wanted.includes(ticketAddress(s.name)));
  if (!space) return { status: 'no-space' };
  const orgId = space.orgId;
  const sender = parseAddress(mail.from);
  const text = cleanText(mail.text) || '(geen tekst)';
  const subject = (mail.subject || '(geen onderwerp)').replace(/^((re|aw|fw|fwd|odp):\s*)+/i, '').trim() || '(geen onderwerp)';

  // reactie op een bestaand ticket?
  const refs = [mail.inReplyTo, ...(mail.references ?? [])].filter(Boolean) as string[];
  if (refs.length) {
    const rows = await db.select().from(tickets).where(eq(tickets.orgId, orgId));
    const match = rows.find((r) => {
      const ids = ((r.extra as Partial<Ticket> & { messageIds?: string[] } | null)?.messageIds ?? []) as string[];
      return refs.some((x) => ids.includes(x));
    });
    if (match) {
      const extra = (match.extra as Record<string, unknown> | null) ?? {};
      const files = [...((extra.files as Attachment[] | undefined) ?? []), ...mail.attachments];
      await db
        .update(tickets)
        .set({
          message: `${match.message}\n\n— ${sender.name || sender.email} (${new Date().toLocaleString('nl-NL')}):\n${text}`,
          // een reactie maakt het ticket weer open en nieuw
          status: match.status === 'afgehandeld' || match.status === 'wachten' ? 'open' : match.status,
          extra: {
            ...extra,
            seenAt: undefined,
            files,
            emailIds: [...((extra.emailIds as string[] | undefined) ?? []), mail.id],
            messageIds: [...(((extra.messageIds as string[] | undefined) ?? [])), ...(mail.messageId ? [mail.messageId] : [])],
          },
        })
        .where(and(eq(tickets.orgId, orgId), eq(tickets.id, match.id)));
      await db.insert(activity).values({ orgId, id: uid(), userId: '', text: `Reactie ontvangen per e-mail: ${subject}` });
      return { status: 'reply', ticketId: match.id };
    }
  }

  // klant bepalen: exact adres, anders hetzelfde bedrijfsdomein, anders nieuwe klant
  const cust = await db.select().from(customers).where(and(eq(customers.orgId, orgId), eq(customers.spaceId, space.id)));
  let customer = cust.find((c) => c.email.toLowerCase() === sender.email);
  if (!customer && sender.domain && !FREE.has(sender.domain)) customer = cust.find((c) => c.email.toLowerCase().endsWith(`@${sender.domain}`));
  let newCustomer = false;
  if (!customer) {
    const id = uid();
    const name = sender.name || (FREE.has(sender.domain) ? sender.email : sender.domain.replace(/\.[a-z]+$/, ''));
    await db.insert(customers).values({ orgId, id, spaceId: space.id, name, kind: 'bedrijf', contact: sender.name, email: sender.email, phone: '', address: '', postcode: '', city: '', kvk: '', bsn: '', btw: '', language: 'pl', notes: 'Automatisch aangemaakt uit een binnengekomen mail.' });
    customer = { id, name } as typeof cust[number];
    newCustomer = true;
  }

  const [first, ...rest] = mail.attachments;
  const id = uid();
  await db.insert(tickets).values({
    orgId,
    id,
    projectId: '',
    subject,
    message: text,
    status: 'open',
    source: 'email',
    fromEmail: sender.email,
    attachmentName: first?.name ?? null,
    attachmentType: first?.mediaType ?? null,
    attachmentData: first?.data ?? null,
    extra: { customerId: customer.id, emailIds: [mail.id], messageIds: mail.messageId ? [mail.messageId] : [], files: rest, priority: 'normaal', newCustomer },
  });
  await db.insert(activity).values({ orgId, id: uid(), userId: '', text: `Ticket uit e-mail: ${subject}${newCustomer ? ` (nieuwe klant: ${customer.name})` : ''}` });
  return { status: 'created', ticketId: id, newCustomer };
}
