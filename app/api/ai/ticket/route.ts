import { NextResponse } from 'next/server';
import { getTenant } from '@/lib/tenant';
import { aiActive } from '@/lib/billing';
import { trackerFor } from '@/lib/ai-usage';
import { CLERK_ON } from '@/lib/clerk-config';
import { parseSpokenTicket } from '@/lib/ai';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(req: Request) {
  const tenant = CLERK_ON ? await getTenant() : null;
  if (CLERK_ON && !tenant) return NextResponse.json({ error: 'Niet ingelogd' }, { status: 401 });
  if (tenant) {
    const blocked = await aiActive(tenant.tenant, tenant.userId);
    if (blocked) return NextResponse.json({ error: blocked }, { status: 402 });
  }
  try {
    const b = (await req.json()) as { transcript?: string; customers?: { id: string; name: string }[]; members?: { id: string; name: string }[] };
    if (!b.transcript?.trim()) return NextResponse.json({ error: 'Spreek of typ eerst wat het ticket moet zijn.' }, { status: 400 });
    const ticket = await parseSpokenTicket({
      transcript: b.transcript,
      customers: (b.customers ?? []).slice(0, 500),
      members: (b.members ?? []).slice(0, 50),
      today: new Date().toISOString().slice(0, 10),
    }, trackerFor(tenant, 'ticket'));
    return NextResponse.json({ ticket });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Het ticket kon niet worden opgesteld.' }, { status: 500 });
  }
}
