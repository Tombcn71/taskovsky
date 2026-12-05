import { NextResponse } from 'next/server';
import { getTenant } from '@/lib/tenant';
import { readFile } from '@/lib/blob';

export const runtime = 'nodejs';

/** Een bewaard bestand openen; alleen uit het eigen kantoor en alleen als je bent ingelogd. */
export async function GET(req: Request) {
  const t = await getTenant();
  if (!t) return NextResponse.json({ error: 'Niet ingelogd' }, { status: 401 });
  const url = new URL(req.url);
  const path = url.searchParams.get('path') ?? '';
  const name = (url.searchParams.get('name') ?? 'bestand').replace(/[\r\n"]/g, '');
  const f = await readFile(t.tenant, path);
  if (!f) return NextResponse.json({ error: 'Bestand niet gevonden' }, { status: 404 });
  return new Response(f.stream, {
    headers: {
      'content-type': f.blob.contentType,
      'content-disposition': `inline; filename="${encodeURIComponent(name)}"`,
      'cache-control': 'private, no-store',
    },
  });
}
