import { NextResponse } from 'next/server';
import { getRequest, uploadRequestItem } from '@/lib/db/portal';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const TYPES = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'image/heic'];
const MAX = 3 * 1024 * 1024;

export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const data = await getRequest(token);
  return data ? NextResponse.json(data) : NextResponse.json({ error: 'not_found' }, { status: 404 });
}

export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  try {
    const { itemId, file } = (await req.json()) as { itemId: string; file: { name: string; mediaType: string; data: string } };
    if (!file?.data || !TYPES.includes(file.mediaType)) return NextResponse.json({ error: 'type' }, { status: 400 });
    if ((file.data.length * 3) / 4 > MAX) return NextResponse.json({ error: 'too_big' }, { status: 400 });
    const complete = await uploadRequestItem(token, itemId, { name: String(file.name).slice(0, 200), mediaType: file.mediaType, data: file.data });
    return NextResponse.json({ ok: true, complete });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'error' }, { status: 400 });
  }
}
