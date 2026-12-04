import { getQuoteTerms } from '@/lib/db/portal';

export const runtime = 'nodejs';

/** De algemene voorwaarden zoals ze met deze offerte zijn meegestuurd. */
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const f = await getQuoteTerms(token);
  if (!f) return new Response('Niet gevonden', { status: 404 });
  return new Response(Buffer.from(f.data, 'base64'), {
    headers: { 'Content-Type': f.mediaType, 'Content-Disposition': `inline; filename="${encodeURIComponent(f.name)}"` },
  });
}
