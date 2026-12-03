import { NextResponse } from 'next/server';
import { getEmail, getTenant } from '@/lib/tenant';
import { changePlan, startCheckout } from '@/lib/billing';
import type { Interval, PlanId } from '@/lib/plans';

export const runtime = 'nodejs';

/** Pakket kiezen: lopend abonnement aanpassen, of naar de betaalpagina van Mollie. */
export async function POST(req: Request) {
  const t = await getTenant();
  if (!t) return NextResponse.json({ error: 'Niet ingelogd' }, { status: 401 });
  try {
    const { plan, interval } = (await req.json()) as { plan: PlanId; interval: Interval };
    if (await changePlan(t.tenant, t.userId, plan, interval)) return NextResponse.json({ changed: true });
    const url = await startCheckout(t.tenant, t.userId, await getEmail(), plan, interval, new URL(req.url).origin);
    return NextResponse.json({ url });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Er ging iets mis.' }, { status: 400 });
  }
}
