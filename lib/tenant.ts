import 'server-only';
import { auth, currentUser } from '@clerk/nextjs/server';

/** Het kantoor van de ingelogde gebruiker: de Clerk-organisatie, of anders het eigen account. */
export async function getTenant() {
  const { userId, orgId } = await auth();
  if (!userId) return null;
  return { tenant: orgId ?? userId, userId };
}

export async function getEmail() {
  const u = await currentUser();
  return u?.primaryEmailAddress?.emailAddress ?? '';
}
