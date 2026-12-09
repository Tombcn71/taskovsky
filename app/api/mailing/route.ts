import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { getTenant } from '@/lib/tenant';
import { CLERK_ON } from '@/lib/clerk-config';
import { db, members } from '@/lib/db';
import { sendMailing } from '@/lib/mailing';

export const runtime = 'nodejs';
export const maxDuration = 60;

/** Een mail aan meerdere klanten tegelijk; alleen de eigenaar. */
export async function POST(req: Request) {
  const t = CLERK_ON ? await getTenant() : null;
  if (!t) return NextResponse.json({ error: 'Versturen kan alleen als je bent ingelogd.' }, { status: 401 });
  const [m] = await db.select({ role: members.role }).from(members).where(and(eq(members.orgId, t.tenant), eq(members.clerkUserId, t.userId)));
  if (m?.role !== 'eigenaar') return NextResponse.json({ error: 'Alleen de eigenaar kan een mailing versturen.' }, { status: 403 });
  const b = (await req.json()) as { ids?: string[]; subject?: string; text?: string };
  const subject = (b.subject ?? '').replace(/[\r\n]+/g, ' ').trim();
  if (!b.ids?.length || !subject || !b.text?.trim()) return NextResponse.json({ error: 'Kies klanten en vul een onderwerp en bericht in.' }, { status: 400 });
  try {
    return NextResponse.json(await sendMailing(t.tenant, b.ids, subject, b.text.slice(0, 20000), new URL(req.url).origin));
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Versturen is niet gelukt.' }, { status: 500 });
  }
}
