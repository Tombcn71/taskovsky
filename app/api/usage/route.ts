import { NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { getTenant } from '@/lib/tenant';
import { db, members } from '@/lib/db';
import { usageSummary } from '@/lib/ai-usage';

export const runtime = 'nodejs';

/** Het AI-gebruik van het kantoor, alleen voor de eigenaar. */
export async function GET() {
  const t = await getTenant();
  if (!t) return NextResponse.json({ error: 'Niet ingelogd' }, { status: 401 });
  const [m] = await db.select({ role: members.role }).from(members).where(and(eq(members.orgId, t.tenant), eq(members.clerkUserId, t.userId)));
  if (m?.role !== 'eigenaar') return NextResponse.json({ error: 'Alleen de eigenaar ziet dit.' }, { status: 403 });
  return NextResponse.json(await usageSummary(t.tenant));
}
