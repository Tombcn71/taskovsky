import { NextResponse } from 'next/server';
import { extractFields, type FieldQuery } from '@/lib/ai';
import { getTenant } from '@/lib/tenant';
import { aiAllowed } from '@/lib/billing';
import { trackerFor } from '@/lib/ai-usage';
import { CLERK_ON } from '@/lib/clerk-config';

export const runtime = 'nodejs';
export const maxDuration = 120;

const TYPES = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'image/gif'];

export async function POST(req: Request) {
  const tenant = CLERK_ON ? await getTenant() : null;
  if (CLERK_ON && !tenant) return NextResponse.json({ error: 'Niet ingelogd' }, { status: 401 });
  if (tenant) {
    const blocked = await aiAllowed(tenant.tenant, tenant.userId);
    if (blocked) return NextResponse.json({ error: blocked }, { status: 402 });
  }
  try {
    const { mediaType, data, fields } = (await req.json()) as { mediaType: string; data: string; fields: FieldQuery[] };
    if (!TYPES.includes(mediaType) || !data || !fields?.length) return NextResponse.json({ error: 'Ongeldig document of geen velden.' }, { status: 400 });
    return NextResponse.json({ fields: await extractFields({ mediaType, data }, fields.slice(0, 40), trackerFor(tenant, 'velden')) });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'De velden konden niet worden uitgelezen.' }, { status: 500 });
  }
}
