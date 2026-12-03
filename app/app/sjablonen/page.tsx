'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

/** Sjablonen staan nu onder Documenten. */
export default function SjablonenRedirect() {
  const router = useRouter();
  useEffect(() => router.replace('/app/documenten?tab=sjablonen'), [router]);
  return null;
}
