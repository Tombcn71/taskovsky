import { getPortalFile } from '@/lib/db/portal';

export const runtime = 'nodejs';

export async function GET(_req: Request, { params }: { params: Promise<{ token: string; id: string }> }) {
  const { token, id } = await params;
  const f = await getPortalFile(token, id);
  if (!f) return new Response('Niet gevonden', { status: 404 });
  return new Response(Buffer.from(f.data, 'base64'), {
    headers: { 'Content-Type': f.mediaType, 'Content-Disposition': `attachment; filename="${encodeURIComponent(f.name)}"` },
  });
}
