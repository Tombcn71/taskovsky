import { NextResponse } from 'next/server';
import { getEmail, getTenant } from '@/lib/tenant';
import { loadWorkspace, wipeWorkspace } from '@/lib/db/workspace';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const t = await getTenant();
  if (!t) return NextResponse.json({ error: 'Niet ingelogd' }, { status: 401 });
  const workspace = await loadWorkspace(t.tenant, t.userId, await getEmail());
  return NextResponse.json({ workspace });
}

export async function DELETE() {
  const t = await getTenant();
  if (!t) return NextResponse.json({ error: 'Niet ingelogd' }, { status: 401 });
  await wipeWorkspace(t.tenant);
  return NextResponse.json({ ok: true });
}
