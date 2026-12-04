import { NextResponse } from 'next/server';
import { ingestMail } from '@/lib/db/inbound';
import { fetchMail, verify } from '@/lib/resend-inbound';

export const runtime = 'nodejs';
export const maxDuration = 60;

/** Resend meldt hier elke binnengekomen mail (email.received). */
export async function POST(req: Request) {
  const payload = await req.text();
  let event: { type: string; data: { email_id: string } };
  try {
    event = verify(payload, req.headers);
  } catch (e) {
    console.error('Ongeldige webhook', e);
    return new NextResponse('ongeldig', { status: 401 });
  }
  if (event.type !== 'email.received') return NextResponse.json({ ok: true, ignored: event.type });
  try {
    const result = await ingestMail(await fetchMail(event.data.email_id));
    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    console.error('Mail verwerken mislukt', e);
    return new NextResponse('fout', { status: 500 }); // Resend probeert het later opnieuw
  }
}
