'use client';

import { UserButton, useUser } from '@clerk/nextjs';
import type { HomeStrings } from '../home-i18n';

/** Rechtsboven op de homepage: uitgelogd Inloggen en Registreren, ingelogd Dashboard en profiel. */
export default function HomeAuth({ s }: { s: HomeStrings }) {
  const { isLoaded, isSignedIn } = useUser();

  if (isLoaded && isSignedIn) {
    return (
      <>
        <a className="hm-btn" href="/app">
          {s.dashboard}
        </a>
        <UserButton />
      </>
    );
  }

  return (
    <>
      <a className="hm-link" href="/sign-in">
        {s.login}
      </a>
      <a className="hm-btn" href="/sign-up">
        {s.register}
      </a>
    </>
  );
}
