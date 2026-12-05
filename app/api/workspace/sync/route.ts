import { NextResponse } from 'next/server';
import { getTenant } from '@/lib/tenant';
import { applyChanges, canSeeTaxIds } from '@/lib/db/workspace';
import type { Changes } from '@/lib/db/changes';

export const runtime = 'nodejs';
export const maxDuration = 30;

export async function POST(req: Request) {
  const t = await getTenant();
  if (!t) return NextResponse.json({ error: 'Niet ingelogd' }, { status: 401 });
  try {
    await applyChanges(t.tenant, (await req.json()) as Changes, await canSeeTaxIds(t.tenant, t.userId));
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Opslaan mislukt' }, { status: 500 });
  }
}
