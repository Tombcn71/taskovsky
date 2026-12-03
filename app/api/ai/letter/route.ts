import { NextResponse } from 'next/server';
import { getTenant } from '@/lib/tenant';
import { CLERK_ON } from '@/lib/clerk-config';
import { draftLetter, type LetterInput } from '@/lib/ai';

export const runtime = 'nodejs';
export const maxDuration = 120;

export async function POST(req: Request) {
  if (CLERK_ON && !(await getTenant())) return NextResponse.json({ error: 'Niet ingelogd' }, { status: 401 });
  try {
    const input = (await req.json()) as LetterInput;
    if (!input?.client?.name || !input.templateName) {
      return NextResponse.json({ error: 'Klant en sjabloon zijn verplicht.' }, { status: 400 });
    }
    const result = await draftLetter(input);
    return NextResponse.json(result);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'De brief kon niet worden opgesteld.' }, { status: 500 });
  }
}
