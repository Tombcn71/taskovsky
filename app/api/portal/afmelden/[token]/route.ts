import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { customers, db, spaces } from '@/lib/db';
import { and } from 'drizzle-orm';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function find(token: string) {
  const [c] = await db.select().from(customers).where(eq(customers.portalToken, token));
  if (!c) return null;
  const [s] = await db.select().from(spaces).where(and(eq(spaces.orgId, c.orgId), eq(spaces.id, c.spaceId)));
  return { c, org: s?.name ?? '' };
}

export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const f = await find((await params).token);
  return f ? NextResponse.json({ org: f.org, lang: f.c.language, done: f.c.mailingOptOut }) : NextResponse.json({ error: 'not_found' }, { status: 404 });
}

/** Afmelden: ook geschikt voor de ene-klik-afmelding van mailprogramma's. */
export async function POST(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const f = await find((await params).token);
  if (!f) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  await db.update(customers).set({ mailingOptOut: true }).where(and(eq(customers.orgId, f.c.orgId), eq(customers.id, f.c.id)));
  return NextResponse.json({ ok: true });
}
