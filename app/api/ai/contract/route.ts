import { NextResponse } from 'next/server';
import { draftContract, type ContractInput } from '@/lib/ai';
import { getTenant } from '@/lib/tenant';
import { CLERK_ON } from '@/lib/clerk-config';

export const runtime = 'nodejs';
export const maxDuration = 120;

export async function POST(req: Request) {
  if (CLERK_ON && !(await getTenant())) return NextResponse.json({ error: 'Niet ingelogd' }, { status: 401 });
  try {
    const input = (await req.json()) as ContractInput;
    if (!input?.company?.name || !input.templateName || !input.contractType) {
      return NextResponse.json({ error: 'Bedrijf en sjabloon zijn verplicht.' }, { status: 400 });
    }
    return NextResponse.json(await draftContract(input));
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Het contract kon niet worden opgesteld.' }, { status: 500 });
  }
}
