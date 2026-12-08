import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { getTenant } from '@/lib/tenant';
import { CLERK_ON } from '@/lib/clerk-config';
import { db, spaces } from '@/lib/db';
import { resend } from '@/lib/resend-inbound';
import { ticketAddress, uid } from '@/app/app/lib/seed';

export const runtime = 'nodejs';

const EMAIL = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

/** Verstuurt het antwoord vanaf het ticketadres van de space, zodat de reactie van de klant weer bij het ticket terechtkomt. */
export async function POST(req: Request) {
  const tenant = CLERK_ON ? await getTenant() : null;
  if (!tenant) return NextResponse.json({ error: 'Versturen kan alleen als je bent ingelogd.' }, { status: 401 });
  const b = (await req.json()) as { spaceId?: string; to?: string; subject?: string; text?: string; replyTo?: string[]; fresh?: boolean };
  if (!b.to || !EMAIL.test(b.to)) return NextResponse.json({ error: 'De klant heeft geen geldig e-mailadres.' }, { status: 400 });
  if (!b.text?.trim()) return NextResponse.json({ error: 'Het antwoord is leeg.' }, { status: 400 });
  const [space] = await db
    .select()
    .from(spaces)
    .where(and(eq(spaces.orgId, tenant.tenant), eq(spaces.id, b.spaceId ?? '')));
  if (!space) return NextResponse.json({ error: 'Space niet gevonden.' }, { status: 404 });

  const address = ticketAddress(space.name);
  const messageId = `<${uid()}@tickets.taskovsky.com>`;
  const ids = (b.replyTo ?? []).filter((x) => /^<[^<>\s]+>$/.test(x));
  const headers: Record<string, string> = { 'Message-ID': messageId };
  if (ids.length) {
    headers['In-Reply-To'] = ids[ids.length - 1];
    headers['References'] = ids.join(' ');
  }
  const subject = (b.subject || '').replace(/[\r\n]+/g, ' ').trim();
  try {
    const sent = await resend().emails.send({
      from: `${space.name.replace(/["<>\r\n]/g, '')} <${address}>`,
      to: [b.to],
      replyTo: address,
      subject: b.fresh || /^re:/i.test(subject) ? subject : `Re: ${subject}`,
      text: b.text.trim().slice(0, 20000),
      headers,
    });
    if (sent.error) {
      console.error(sent.error);
      return NextResponse.json({ error: 'Versturen is niet gelukt.' }, { status: 502 });
    }
    return NextResponse.json({ ok: true, messageId });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Versturen is niet gelukt.' }, { status: 500 });
  }
}
