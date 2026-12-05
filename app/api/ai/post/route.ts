import { NextResponse } from 'next/server';
import { getTenant } from '@/lib/tenant';
import { aiAllowed } from '@/lib/billing';
import { CLERK_ON } from '@/lib/clerk-config';
import { readPost } from '@/lib/ai';

export const runtime = 'nodejs';
export const maxDuration = 120;

const ALLOWED = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'image/gif'];

export async function POST(req: Request) {
  const tenant = CLERK_ON ? await getTenant() : null;
  if (CLERK_ON && !tenant) return NextResponse.json({ error: 'Niet ingelogd' }, { status: 401 });
  if (tenant) {
    const blocked = await aiAllowed(tenant.tenant, tenant.userId);
    if (blocked) return NextResponse.json({ error: blocked }, { status: 402 });
  }
  try {
    const { mediaType, data, name } = (await req.json()) as { mediaType?: string; data?: string; name?: string };
    if (!mediaType || !data || !ALLOWED.includes(mediaType)) return NextResponse.json({ error: 'Upload een pdf of afbeelding.' }, { status: 400 });
    return NextResponse.json({ post: await readPost({ mediaType, data }, name ?? 'brief') });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'De brief kon niet worden gelezen.' }, { status: 500 });
  }
}
