import { NextResponse } from 'next/server';
import { getRating, saveRating } from '@/lib/db/portal';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const data = await getRating(token);
  return data ? NextResponse.json(data) : NextResponse.json({ error: 'not_found' }, { status: 404 });
}

export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  try {
    await saveRating(token, await req.json());
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'error' }, { status: 400 });
  }
}
