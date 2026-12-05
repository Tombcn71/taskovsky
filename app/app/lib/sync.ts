import type { Changes, Collection } from '@/lib/db/changes';
import type { LogEntry, Workspace } from './types';

/** Wat is er veranderd tussen twee versies van een lijst (op id)? */
function diffList<T extends { id: string }>(prev: T[], next: T[]): Collection<T> | undefined {
  const before = new Map(prev.map((x) => [x.id, JSON.stringify(x)]));
  const nextIds = new Set(next.map((x) => x.id));
  const upsert = next.filter((x) => before.get(x.id) !== JSON.stringify(x));
  const del = prev.filter((x) => !nextIds.has(x.id)).map((x) => x.id);
  return upsert.length || del.length ? { upsert, delete: del } : undefined;
}

const sameLog = (a: LogEntry, b: LogEntry) => a.at === b.at && a.text === b.text && a.userId === b.userId;

/** Alleen de wijzigingen, zodat er zo min mogelijk naar de server gaat. Leeg = niets te doen. */
export function diffWorkspace(prev: Workspace, next: Workspace): Changes | null {
  const c: Changes = {
    orgName: prev.orgName !== next.orgName ? next.orgName : undefined,
    members: diffList(prev.members, next.members),
    spaces: diffList(prev.spaces, next.spaces),
    clients: diffList(prev.clients, next.clients),
    tasks: diffList(prev.tasks, next.tasks),
    tickets: diffList(prev.tickets, next.tickets),
    templates: diffList(prev.templates, next.templates),
    docs: diffList(prev.docs ?? [], next.docs ?? []),
    customers: diffList(prev.customers ?? [], next.customers ?? []),
    agreements: diffList(prev.agreements ?? [], next.agreements ?? []),
    timeEntries: diffList(prev.timeEntries ?? [], next.timeEntries ?? []),
    quotes: diffList(prev.quotes ?? [], next.quotes ?? []),
    post: diffList(prev.post ?? [], next.post ?? []),
  };
  // nieuwe activiteit staat bovenaan de lijst
  const head = prev.log[0];
  const added: LogEntry[] = [];
  for (const e of next.log) {
    if (head && sameLog(e, head)) break;
    added.push(e);
  }
  if (added.length) c.log = added;
  const any = Object.values(c).some((v) => v !== undefined);
  return any ? c : null;
}
