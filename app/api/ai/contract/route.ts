import { NextResponse } from 'next/server';
import { draftContract, type ContractInput } from '@/lib/ai';
import { getTenant } from '@/lib/tenant';
import { aiAllowed } from '@/lib/billing';
import { trackerFor } from '@/lib/ai-usage';
import { CLERK_ON } from '@/lib/clerk-config';

export const runtime = 'nodejs';
export const maxDuration = 120;

export async function POST(req: Request) {
  const tenant = CLERK_ON ? await getTenant() : null;
  if (CLERK_ON && !tenant) return NextResponse.json({ error: 'Niet ingelogd' }, { status: 401 });
  if (tenant) {
    const blocked = await aiAllowed(tenant.tenant, tenant.userId);
    if (blocked) return NextResponse.json({ error: blocked }, { status: 402 });
  }
  try {
    const input = (await req.json()) as ContractInput;
    if (!input?.company?.name || !input.templateName || !input.contractType) {
      return NextResponse.json({ error: 'Bedrijf en sjabloon zijn verplicht.' }, { status: 400 });
    }
    return NextResponse.json(await draftContract(input, trackerFor(tenant, 'contract')));
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Het contract kon niet worden opgesteld.' }, { status: 500 });
  }
}
