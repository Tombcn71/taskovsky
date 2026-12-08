'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { CLERK_ON } from '@/lib/clerk-config';
import { diffWorkspace } from './sync';
import { restrictWorkspace } from './access';
import { logToToast, useToast } from '../components/feedback';
import { t } from './i18n';
import { createWorkspace, uid } from './seed';
import type { Workspace } from './types';

const KEY = 'taskovsky-prototype-v3';

interface Store {
  ws: Workspace | null;
  ready: boolean;
  login: (name: string, email: string, orgName: string) => void;
  logout: () => void;
  update: (fn: (ws: Workspace) => Workspace, logText?: string) => void;
  reset: () => void;
  /** Ingelogd via Clerk: werkomgeving uit de database laden (en bij de eerste keer aanmaken). */
  loadRemote: (name: string, orgName: string) => Promise<void>;
  /** Opslaan in de database mislukt. */
  syncError: boolean;
}

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ws, setWs] = useState<Workspace | null>(null);
  const [ready, setReady] = useState(false);

  const [syncError, setSyncError] = useState(false);
  const toast = useToast();
  // laatste versie die de database kent
  const synced = useRef<Workspace | null>(null);

  useEffect(() => {
    if (CLERK_ON) return; // met Clerk komt alles uit de database (zie loadRemote)
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setWs(JSON.parse(raw));
    } catch {}
    setReady(true);
  }, []);

  // database: wijzigingen kort na elkaar bundelen en alleen het verschil opslaan
  useEffect(() => {
    if (!CLERK_ON || !ws || !synced.current) return;
    const timer = setTimeout(async () => {
      const prev = synced.current;
      if (!prev) return;
      const changes = diffWorkspace(prev, ws);
      if (!changes) return;
      synced.current = ws; // meteen bijwerken, zodat een volgende wijziging niets dubbel stuurt
      try {
        const res = await fetch('/api/workspace/sync', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(changes) });
        if (!res.ok) throw new Error(String(res.status));
        setSyncError(false);
      } catch (e) {
        console.error('Opslaan mislukt', e);
        if (synced.current === ws) synced.current = prev; // bij de volgende wijziging opnieuw proberen
        setSyncError(true);
        toast(t('Opslaan mislukt. Bij je volgende wijziging proberen we het opnieuw.'), 'error');
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [ws, toast]);

  const loadRemote = useCallback(async (name: string, orgName: string) => {
    try {
      let res = await fetch('/api/workspace', { cache: 'no-store' });
      let json = await res.json();
      if (res.ok && !json.workspace) {
        let chosen: { plan?: string; interval?: string } = {};
        try {
          chosen = JSON.parse(localStorage.getItem('tk-plan') ?? '{}');
          localStorage.removeItem('tk-plan');
        } catch {}
        res = await fetch('/api/workspace/init', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, orgName, plan: chosen.plan, interval: chosen.interval }),
        });
        json = await res.json();
      }
      if (json.workspace) {
        let w: Workspace = json.workspace;
        try {
          const space = localStorage.getItem('tk-space');
          if (space && w.spaces.some((x) => x.id === space)) w = { ...w, currentSpaceId: space };
        } catch {}
        synced.current = w;
        setWs(w);
      }
    } catch (e) {
      console.error('Laden mislukt', e);
    } finally {
      setReady(true);
    }
  }, []);

  // gekozen space onthouden (staat niet in de database)
  useEffect(() => {
    if (!CLERK_ON || !ws?.currentSpaceId) return;
    try {
      localStorage.setItem('tk-space', ws.currentSpaceId);
    } catch {}
  }, [ws?.currentSpaceId]);

  useEffect(() => {
    if (!ready || CLERK_ON) return;
    try {
      if (ws) localStorage.setItem(KEY, JSON.stringify(ws));
      else localStorage.removeItem(KEY);
    } catch {
      // opslag vol (bijv. grote bijlagen): sla op zonder bijlagen
      if (ws) {
        try {
          const slim = { ...ws, tickets: ws.tickets.map((t) => ({ ...t, attachment: undefined })) };
          localStorage.setItem(KEY, JSON.stringify(slim));
        } catch {}
      }
    }
  }, [ws, ready]);

  const login = useCallback((name: string, email: string, orgName: string) => {
    setWs((prev) => {
      if (prev) {
        const existing = prev.members.find((m) => m.email.toLowerCase() === email.toLowerCase());
        if (existing) {
          return {
            ...prev,
            currentUserId: existing.id,
            members: prev.members.map((m) => (m.id === existing.id ? { ...m, status: 'actief', name: m.name || name } : m)),
          };
        }
      }
      return createWorkspace(name, email, orgName);
    });
  }, []);

  const logout = useCallback(() => {
    if (CLERK_ON) {
      synced.current = null;
      return setWs(null);
    }
    setWs((prev) => (prev ? { ...prev, currentUserId: '' } : prev));
  }, []);

  const update = useCallback(
    (fn: (ws: Workspace) => Workspace, logText?: string) => {
      if (logText) toast(logToToast(logText));
    setWs((prev) => {
      if (!prev) return prev;
      const next = fn(prev);
      if (!logText) return next;
      return { ...next, log: [{ at: new Date().toISOString(), userId: prev.currentUserId, text: logText }, ...next.log].slice(0, 200) };
    });
    },
    [toast],
  );

  const reset = useCallback(() => {
    if (CLERK_ON) {
      // database leegmaken en leeg opnieuw beginnen (zonder voorbeelddata)
      const cur = synced.current;
      const me = cur?.members.find((m) => m.id === cur.currentUserId);
      fetch('/api/workspace', { method: 'DELETE' })
        .then(() =>
          fetch('/api/workspace/init', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: me?.name, orgName: cur?.orgName, empty: true }),
          }),
        )
        .finally(() => {
          synced.current = null;
          setWs(null); // de app laadt daarna het lege kantoor
        });
      return;
    }
    setWs(null);
  }, []);

  return <StoreContext.Provider value={{ ws, ready, login, logout, update, reset, loadRemote, syncError }}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const s = useContext(StoreContext);
  if (!s) throw new Error('useStore buiten StoreProvider');
  return s;
}

/** Workspace + ingelogde gebruiker; alleen te gebruiken binnen de ingelogde shell. */
export function useWorkspace() {
  const { ws: full, update } = useStore();
  if (!full) throw new Error('Geen workspace');
  const me = full.members.find((m) => m.id === full.currentUserId)!;
  const all = restrictWorkspace(full, me);
  const isOwner = me?.role === 'eigenaar';
  const spaces = all.spaces.filter((s) => isOwner || s.memberIds.includes(me?.id ?? ''));
  const active = spaces.filter((s) => !s.inactive);
  const space = active.find((s) => s.id === all.currentSpaceId) ?? active[0] ?? spaces[0];
  // Projecten, taken en tickets van de gekozen space; team en sjablonen gelden voor alle spaces.
  const clients = all.clients.filter((c) => c.spaceId === space?.id);
  const ids = new Set(clients.map((c) => c.id));
  const customers = (all.customers ?? []).filter((c) => c.spaceId === space?.id);
  const cids = new Set(customers.map((c) => c.id));
  // hoort bij deze space via het project of via de klant (een ticket uit de mail heeft nog geen project)
  const inSpace = (x: { clientId?: string; customerId?: string }) => (x.clientId ? ids.has(x.clientId) : false) || (x.customerId ? cids.has(x.customerId) : false);
  const ws = {
    ...all,
    spaces,
    clients,
    customers,
    tasks: all.tasks.filter(inSpace),
    tickets: all.tickets.filter((t) => inSpace(t) || (!t.clientId && !t.customerId)),
    docs: (all.docs ?? []).filter((d) => d.spaceId === space?.id || inSpace(d)),
    agreements: (all.agreements ?? []).filter((a) => cids.has(a.customerId)),
  };
  const memberName = (id: string) => all.members.find((m) => m.id === id)?.name ?? '—';
  const clientName = (id: string) => all.clients.find((c) => c.id === id)?.name ?? '—';
  const customerName = (id?: string) => (all.customers ?? []).find((c) => c.id === id)?.name ?? '';
  /** Klant van een project (via project → klant). */
  const customerOf = (projectId?: string) => (all.customers ?? []).find((c) => c.id === all.clients.find((p) => p.id === projectId)?.customerId);
  /** Klant van een ticket, taak of document: rechtstreeks, anders via het project. */
  const customerFor = (x?: { customerId?: string; clientId?: string }) =>
    x ? (all.customers ?? []).find((c) => c.id === x.customerId) ?? customerOf(x.clientId) : undefined;
  return { ws, space, me, isOwner, update, memberName, clientName, customerName, customerOf, customerFor, uid };
}
