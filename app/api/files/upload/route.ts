import { NextResponse } from 'next/server';
import { issueSignedToken } from '@vercel/blob';
import { type HandleUploadPresignedBody, handleUploadPresigned } from '@vercel/blob/client';
import { getTenant } from '@/lib/tenant';

export const runtime = 'nodejs';

export const MAX_FILE = 20 * 1024 * 1024;

/** Laat de browser een brief rechtstreeks naar Vercel Blob uploaden (ook groter dan 4,5 MB), alleen in de map van het eigen kantoor. */
export async function POST(request: Request) {
  const t = await getTenant();
  if (!t) return NextResponse.json({ error: 'Niet ingelogd' }, { status: 401 });
  try {
    const body = (await request.json()) as HandleUploadPresignedBody;
    const res = await handleUploadPresigned({
      body,
      request,
      getSignedToken: async (pathname) => {
        if (!pathname.startsWith(`${t.tenant}/post/`) || pathname.includes('..')) throw new Error('Niet toegestaan');
        const token = await issueSignedToken({
          pathname,
          operations: ['put'],
          allowedContentTypes: ['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'image/gif'],
          maximumSizeInBytes: MAX_FILE,
          validUntil: Date.now() + 60 * 60 * 1000,
        });
        return { token, urlOptions: { addRandomSuffix: false, allowOverwrite: false, validUntil: Date.now() + 10 * 60 * 1000 } };
      },
    });
    return NextResponse.json(res);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Upload mislukt' }, { status: 400 });
  }
}
