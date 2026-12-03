import { NextResponse } from 'next/server';
import { processPayment } from '@/lib/billing';

export const runtime = 'nodejs';

/** Mollie stuurt alleen het id; de status halen we zelf op (een nepmelding kan dus niets aanzetten). */
export async function POST(req: Request) {
  const form = await req.formData();
  const id = String(form.get('id') ?? '');
  if (!/^tr_[A-Za-z0-9]+$/.test(id)) return new NextResponse('ok');
  try {
    await processPayment(id);
  } catch (e) {
    console.error('Mollie-webhook', e);
    return new NextResponse('fout', { status: 500 }); // Mollie probeert het later opnieuw
  }
  return new NextResponse('ok');
}
