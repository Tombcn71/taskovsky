'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { CLERK_ON } from '@/lib/clerk-config';
import type { BillingState } from '@/lib/plans';
import { useStore } from '../lib/store';

interface Ctx {
  billing: BillingState | null;
  refresh: (after?: 'payment') => Promise<BillingState | null>;
}

const BillingContext = createContext<Ctx>({ billing: null, refresh: async () => null });
export const useBilling = () => useContext(BillingContext);

/** Abonnementsgegevens van het kantoor (alleen met inloggen; de demo heeft geen abonnement). */
export function BillingProvider({ children }: { children: ReactNode }) {
  const { ws } = useStore();
  const [billing, setBilling] = useState<BillingState | null>(null);
  const loaded = Boolean(ws);

  const refresh = useCallback(async (after?: 'payment') => {
    if (!CLERK_ON) return null;
    try {
      const res = after === 'payment' ? await fetch('/api/billing/refresh', { method: 'POST' }) : await fetch('/api/billing', { cache: 'no-store' });
      const json = await res.json();
      setBilling(json.billing ?? null);
      return json.billing ?? null;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    if (loaded) refresh();
  }, [loaded, refresh]);

  return <BillingContext.Provider value={{ billing, refresh }}>{children}</BillingContext.Provider>;
}
