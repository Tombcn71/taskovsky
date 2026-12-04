import { NextResponse } from 'next/server';
import { auth, clerkClient } from '@clerk/nextjs/server';

export const runtime = 'nodejs';

/** Medewerker echt uitnodigen: Clerk stuurt de mail; alleen de eigenaar (org-admin) mag dit. */
export async function POST(req: Request) {
  const { userId, orgId, orgRole } = await auth();
  if (!userId) return NextResponse.json({ error: 'Niet ingelogd' }, { status: 401 });
  if (!orgId) return NextResponse.json({ error: 'Maak eerst een organisatie aan om collega’s uit te nodigen.' }, { status: 400 });
  if (orgRole !== 'org:admin') return NextResponse.json({ error: 'Alleen de eigenaar kan uitnodigen.' }, { status: 403 });
  const { email, role } = (await req.json()) as { email?: string; role?: 'eigenaar' | 'medewerker' };
  if (!email) return NextResponse.json({ error: 'E-mailadres ontbreekt.' }, { status: 400 });
  try {
    const clerk = await clerkClient();
    await clerk.organizations.createOrganizationInvitation({
      organizationId: orgId,
      emailAddress: email,
      inviterUserId: userId,
      role: role === 'eigenaar' ? 'org:admin' : 'org:member',
      redirectUrl: `${new URL(req.url).origin}/sign-up`,
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    const msg = (e as { errors?: { longMessage?: string; message?: string }[] }).errors?.[0];
    return NextResponse.json({ error: msg?.longMessage ?? msg?.message ?? 'Uitnodigen is niet gelukt.' }, { status: 400 });
  }
}
