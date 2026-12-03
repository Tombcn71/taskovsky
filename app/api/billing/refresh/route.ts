import { NextResponse } from 'next/server';
import { getTenant } from '@/lib/tenant';
import { getBilling, refreshPending } from '@/lib/billing';

export const runtime = 'nodejs';

export async function POST() {
  const t = await getTenant();
  if (!t) return NextResponse.json({ error: 'Niet ingelogd' }, { status: 401 });
  await refreshPending(t.tenant);
  return NextResponse.json({ billing: await getBilling(t.tenant, t.userId) });
}
