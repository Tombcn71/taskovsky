import { NextResponse } from 'next/server';
import { getEmail, getTenant } from '@/lib/tenant';
import { initWorkspace, loadWorkspace } from '@/lib/db/workspace';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const t = await getTenant();
  if (!t) return NextResponse.json({ error: 'Niet ingelogd' }, { status: 401 });
  const { name, orgName, plan, interval } = (await req.json()) as { name?: string; orgName?: string; plan?: string; interval?: string };
  const email = await getEmail();
  await initWorkspace(t.tenant, t.userId, name || email, email, orgName || 'Mijn administratiekantoor', false, { plan, interval });
  return NextResponse.json({ workspace: await loadWorkspace(t.tenant, t.userId, email) });
}
