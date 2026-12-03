import { NextResponse } from 'next/server';
import { getTenant } from '@/lib/tenant';
import { cancelSubscription, getBilling } from '@/lib/billing';

export const runtime = 'nodejs';

export async function POST() {
  const t = await getTenant();
  if (!t) return NextResponse.json({ error: 'Niet ingelogd' }, { status: 401 });
  try {
    await cancelSubscription(t.tenant, t.userId);
    return NextResponse.json({ billing: await getBilling(t.tenant, t.userId) });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Er ging iets mis.' }, { status: 400 });
  }
}
