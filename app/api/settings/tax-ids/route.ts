import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { getTenant } from '@/lib/tenant';
import { db, members, workspaces } from '@/lib/db';

export const runtime = 'nodejs';

/** Alleen de eigenaar bepaalt of medewerkers het BSN en het omzetbelastingnummer van klanten mogen zien. */
export async function POST(req: Request) {
  const t = await getTenant();
  if (!t) return NextResponse.json({ error: 'Niet ingelogd' }, { status: 401 });
  const [m] = await db.select({ role: members.role }).from(members).where(and(eq(members.orgId, t.tenant), eq(members.clerkUserId, t.userId)));
  if (m?.role !== 'eigenaar') return NextResponse.json({ error: 'Alleen de eigenaar kan dit instellen.' }, { status: 403 });
  const { value } = (await req.json()) as { value?: boolean };
  await db.update(workspaces).set({ staffSeesTaxIds: value === true }).where(eq(workspaces.id, t.tenant));
  return NextResponse.json({ ok: true });
}
