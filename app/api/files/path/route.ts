import { NextResponse } from 'next/server';
import { getTenant } from '@/lib/tenant';
import { CLERK_ON } from '@/lib/clerk-config';
import { blobEnabled, newPath } from '@/lib/blob';

export const runtime = 'nodejs';

/** Geeft het pad waar de browser een bestand rechtstreeks in Blob mag zetten. Zonder Blob (lokaal): geen pad. */
export async function POST(req: Request) {
  if (!CLERK_ON || !blobEnabled()) return NextResponse.json({ pathname: null });
  const t = await getTenant();
  if (!t) return NextResponse.json({ error: 'Niet ingelogd' }, { status: 401 });
  if (!blobEnabled()) return NextResponse.json({ pathname: null });
  const { name } = (await req.json()) as { name?: string };
  return NextResponse.json({ pathname: newPath(t.tenant, 'post', name ?? 'brief') });
}
