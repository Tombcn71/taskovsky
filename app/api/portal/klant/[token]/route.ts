import { NextResponse } from 'next/server';
import { getPortal } from '@/lib/db/portal';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const data = await getPortal(token);
  return data ? NextResponse.json(data) : NextResponse.json({ error: 'not_found' }, { status: 404 });
}
