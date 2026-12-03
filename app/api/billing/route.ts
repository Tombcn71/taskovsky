import { NextResponse } from 'next/server';
import { getTenant } from '@/lib/tenant';
import { getBilling } from '@/lib/billing';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const t = await getTenant();
  if (!t) return NextResponse.json({ error: 'Niet ingelogd' }, { status: 401 });
  return NextResponse.json({ billing: await getBilling(t.tenant, t.userId) });
}
