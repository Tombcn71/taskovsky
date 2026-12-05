import { NextResponse } from 'next/server';
import { getTenant } from '@/lib/tenant';
import { aiAllowed } from '@/lib/billing';
import { CLERK_ON } from '@/lib/clerk-config';
import { readPost } from '@/lib/ai';
import { blobEnabled, saveFile } from '@/lib/blob';

export const runtime = 'nodejs';
export const maxDuration = 120;

const ALLOWED = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'image/gif'];
const MAX = 4.4 * 1024 * 1024; // Vercel laat maximaal 4,5 MB per aanvraag toe

/**
 * Een brief lezen met de AI en bewaren in Vercel Blob.
 * Komt binnen als formulier (bestand zelf, voor scans) of als JSON met base64 (bijlage uit een ticket).
 * Zonder Blob (lokaal) geven we alleen de uitgelezen gegevens terug en blijft het bestand in de browser.
 */
export async function POST(req: Request) {
  const tenant = CLERK_ON ? await getTenant() : null;
  if (CLERK_ON && !tenant) return NextResponse.json({ error: 'Niet ingelogd' }, { status: 401 });
  if (tenant) {
    const blocked = await aiAllowed(tenant.tenant, tenant.userId);
    if (blocked) return NextResponse.json({ error: blocked }, { status: 402 });
  }
  try {
    let bytes: Buffer;
    let mediaType: string;
    let name: string;
    if ((req.headers.get('content-type') ?? '').includes('multipart/form-data')) {
      const f = (await req.formData()).get('file');
      if (!(f instanceof File)) return NextResponse.json({ error: 'Upload een pdf of afbeelding.' }, { status: 400 });
      bytes = Buffer.from(await f.arrayBuffer());
      mediaType = f.type;
      name = f.name;
    } else {
      const b = (await req.json()) as { mediaType?: string; data?: string; name?: string };
      bytes = Buffer.from(b.data ?? '', 'base64');
      mediaType = b.mediaType ?? '';
      name = b.name ?? 'brief';
    }
    if (!ALLOWED.includes(mediaType) || bytes.length === 0) return NextResponse.json({ error: 'Upload een pdf of afbeelding.' }, { status: 400 });
    if (bytes.length > MAX) return NextResponse.json({ error: 'Het bestand is groter dan 4 MB.' }, { status: 413 });
    const post = await readPost({ mediaType, data: bytes.toString('base64') }, name);
    const blobPath = tenant && blobEnabled() ? await saveFile(tenant.tenant, 'post', name, bytes, mediaType) : undefined;
    return NextResponse.json({ post, blobPath });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'De brief kon niet worden gelezen of bewaard.' }, { status: 500 });
  }
}
