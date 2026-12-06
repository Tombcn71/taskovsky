import { NextResponse } from 'next/server';
import { getTenant } from '@/lib/tenant';
import { CLERK_ON } from '@/lib/clerk-config';
import { extractAssessment } from '@/lib/ai';
import { trackerFor } from '@/lib/ai-usage';

export const runtime = 'nodejs';
export const maxDuration = 60;

const ALLOWED = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'image/gif'];

export async function POST(req: Request) {
  const tenant = CLERK_ON ? await getTenant() : null;
  if (CLERK_ON && !tenant) return NextResponse.json({ error: 'Niet ingelogd' }, { status: 401 });
  try {
    const { mediaType, data } = (await req.json()) as { mediaType?: string; data?: string };
    if (!mediaType || !data || !ALLOWED.includes(mediaType)) {
      return NextResponse.json({ error: 'Upload een pdf of afbeelding.' }, { status: 400 });
    }
    const assessment = await extractAssessment({ mediaType, data }, trackerFor(tenant, 'aanslag'));
    return NextResponse.json({ assessment });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Het document kon niet worden gelezen.' }, { status: 500 });
  }
}
