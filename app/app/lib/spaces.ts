import type { Workspace } from './types';

/** Een space verwijderen met alles wat erin zit: projecten, taken, tickets, klanten, documenten, offertes, post en tijdboekingen. */
export function removeSpace(w: Workspace, id: string): Workspace {
  const spaces = w.spaces.filter((s) => s.id !== id);
  const projectIds = new Set(w.clients.filter((c) => c.spaceId === id).map((c) => c.id));
  const customerIds = new Set((w.customers ?? []).filter((c) => c.spaceId === id).map((c) => c.id));
  const inSpace = (x: { clientId?: string; customerId?: string }) => Boolean((x.clientId && projectIds.has(x.clientId)) || (x.customerId && customerIds.has(x.customerId)));
  const tasks = w.tasks.filter((x) => !inSpace(x));
  const tickets = w.tickets.filter((x) => !inSpace(x));
  const taskIds = new Set(tasks.map((x) => x.id));
  const ticketIds = new Set(tickets.map((x) => x.id));
  const active = spaces.filter((s) => !s.inactive);
  return {
    ...w,
    spaces,
    currentSpaceId: w.currentSpaceId === id ? (active[0] ?? spaces[0]).id : w.currentSpaceId,
    clients: w.clients.filter((c) => c.spaceId !== id),
    tasks,
    tickets,
    customers: (w.customers ?? []).filter((c) => c.spaceId !== id),
    agreements: (w.agreements ?? []).filter((a) => !customerIds.has(a.customerId)),
    docs: (w.docs ?? []).filter((d) => d.spaceId !== id),
    quotes: (w.quotes ?? []).filter((q) => q.spaceId !== id),
    post: (w.post ?? []).filter((p) => p.spaceId !== id),
    timeEntries: (w.timeEntries ?? []).filter((e) => (e.ticketId ? ticketIds.has(e.ticketId) : e.taskId ? taskIds.has(e.taskId) : true)),
  };
}
