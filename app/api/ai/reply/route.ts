import { NextResponse } from 'next/server';
import { getTenant } from '@/lib/tenant';
import { aiActive } from '@/lib/billing';
import { trackerFor } from '@/lib/ai-usage';
import { CLERK_ON } from '@/lib/clerk-config';
import { polishReply, replyLanguage } from '@/lib/ai';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(req: Request) {
  const tenant = CLERK_ON ? await getTenant() : null;
  if (CLERK_ON && !tenant) return NextResponse.json({ error: 'Niet ingelogd' }, { status: 401 });
  if (tenant) {
    const blocked = await aiActive(tenant.tenant, tenant.userId);
    if (blocked) return NextResponse.json({ error: blocked }, { status: 402 });
  }
  try {
    const b = (await req.json()) as { message?: string; notes?: string; customerName?: string; language?: string; senderName?: string; officeName?: string };
    if (!b.notes?.trim()) return NextResponse.json({ error: 'Spreek of typ eerst kort wat je wilt antwoorden.' }, { status: 400 });
    const content = await polishReply({
      message: b.message ?? '',
      notes: b.notes.trim().slice(0, 4000),
      customerName: b.customerName ?? '',
      language: replyLanguage(b.language),
      senderName: b.senderName ?? '',
      officeName: b.officeName ?? '',
    }, trackerFor(tenant, 'antwoord'));
    return NextResponse.json({ content });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Het antwoord kon niet worden opgesteld.' }, { status: 500 });
  }
}
