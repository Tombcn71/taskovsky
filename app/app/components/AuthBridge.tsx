'use client';

import { SignOutButton, UserButton, useOrganization, useUser } from '@clerk/nextjs';
import { useEffect, useRef } from 'react';
import { useStore } from '../lib/store';
import { t } from '../lib/i18n';

/** Koppelt de ingelogde Clerk-gebruiker aan de werkomgeving in de app (gegevens staan nog in de browser). */
export function AuthBridge() {
  const { ws, loadRemote } = useStore();
  const { isLoaded, isSignedIn, user } = useUser();
  const { organization } = useOrganization();
  const started = useRef(false);

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !user || ws || started.current) return;
    started.current = true;
    const email = user.primaryEmailAddress?.emailAddress ?? '';
    loadRemote(user.fullName || email, organization?.name || t('Mijn administratiekantoor')).finally(() => {
      started.current = false;
    });
  }, [isLoaded, isSignedIn, user, organization, ws, loadRemote]);

  return null;
}

export function AuthLogout({ onBefore }: { onBefore: () => void }) {
  return (
    <SignOutButton redirectUrl="/">
      <button className="tk-link" onClick={onBefore}>
        {t('Uitloggen')}
      </button>
    </SignOutButton>
  );
}

export function AuthUserButton() {
  return <UserButton />;
}
