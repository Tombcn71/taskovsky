import { NextResponse } from 'next/server';
import { getTenant } from '@/lib/tenant';
import { aiActive } from '@/lib/billing';
import { trackerFor } from '@/lib/ai-usage';
import { CLERK_ON } from '@/lib/clerk-config';
import { readPost } from '@/lib/ai';
import { blobEnabled, readBytes, saveFile } from '@/lib/blob';

export const runtime = 'nodejs';
export const maxDuration = 120;

const ALLOWED = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'image/gif'];
const MAX_BODY = 4.4 * 1024 * 1024; // Vercel laat maximaal 4,5 MB per aanvraag toe
const MAX_AI = 4.5 * 1024 * 1024; // de AI leest een afbeelding tot 5 MB

/**
 * Een brief lezen met de AI. Drie manieren om het bestand aan te leveren:
 * 1. Formulier met het bestand (of een verkleinde kopie van een foto, met `blobPath` van het origineel dat al in Blob staat).
 * 2. JSON met base64 (bijlage uit een ticket): wordt hier in Blob bewaard.
 * 3. JSON met `blobPath` (grote pdf die de browser al in Blob heeft gezet): wordt uit Blob gelezen.
 * Zonder Blob (lokaal) geven we alleen de gegevens terug en blijft het bestand in de browser.
 */
export async function POST(req: Request) {
  const tenant = CLERK_ON ? await getTenant() : null;
  if (CLERK_ON && !tenant) return NextResponse.json({ error: 'Niet ingelogd' }, { status: 401 });
  if (tenant) {
    const blocked = await aiActive(tenant.tenant, tenant.userId);
    if (blocked) return NextResponse.json({ error: blocked }, { status: 402 });
  }
  try {
    let bytes: Buffer | undefined;
    let mediaType = '';
    let name = 'brief';
    let blobPath: string | undefined;
    let store = false;
    if ((req.headers.get('content-type') ?? '').includes('multipart/form-data')) {
      const form = await req.formData();
      const f = form.get('file');
      if (!(f instanceof File)) return NextResponse.json({ error: 'Upload een pdf of afbeelding.' }, { status: 400 });
      bytes = Buffer.from(await f.arrayBuffer());
      mediaType = f.type;
      name = f.name;
      const given = form.get('blobPath');
      if (typeof given === 'string' && given) {
        if (!tenant || !given.startsWith(`${tenant.tenant}/`) || given.includes('..')) return NextResponse.json({ error: 'Niet toegestaan' }, { status: 403 });
        blobPath = given;
      } else store = true;
    } else {
      const b = (await req.json()) as { mediaType?: string; data?: string; name?: string; blobPath?: string };
      name = b.name ?? 'brief';
      if (b.blobPath) {
        if (!tenant) return NextResponse.json({ error: 'Niet ingelogd' }, { status: 401 });
        const got = await readBytes(tenant.tenant, b.blobPath);
        if (!got) return NextResponse.json({ error: 'Het bestand is niet gevonden.' }, { status: 404 });
        bytes = got.bytes;
        mediaType = b.mediaType || got.mediaType;
        blobPath = b.blobPath;
      } else {
        bytes = Buffer.from(b.data ?? '', 'base64');
        mediaType = b.mediaType ?? '';
        store = true;
      }
    }
    if (!ALLOWED.includes(mediaType) || !bytes || bytes.length === 0) return NextResponse.json({ error: 'Upload een pdf of afbeelding.' }, { status: 400 });
    if (store && bytes.length > MAX_BODY) return NextResponse.json({ error: 'Het bestand is te groot.' }, { status: 413 });
    if (mediaType !== 'application/pdf' && bytes.length > MAX_AI) return NextResponse.json({ error: 'De foto is te groot om te lezen. Maak hem kleiner.' }, { status: 413 });
    const post = await readPost({ mediaType, data: bytes.toString('base64') }, name, trackerFor(tenant, 'post'));
    if (store && tenant && blobEnabled()) blobPath = await saveFile(tenant.tenant, 'post', name, bytes, mediaType);
    return NextResponse.json({ post, blobPath });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'De brief kon niet worden gelezen of bewaard.' }, { status: 500 });
  }
}
