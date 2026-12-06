import type { Workspace } from './types';

/** Een ticket verwijderen met wat eraan hangt: tijdboekingen, taken, documenten en de brieven (die blijven in het klantarchief). */
export function removeTicket(w: Workspace, id: string): Workspace {
  return {
    ...w,
    tickets: w.tickets.filter((x) => x.id !== id).map((x) => (x.parentId === id ? { ...x, parentId: undefined } : x)),
    tasks: w.tasks.filter((x) => x.ticketId !== id),
    timeEntries: (w.timeEntries ?? []).filter((e) => e.ticketId !== id),
    docs: (w.docs ?? []).filter((d) => d.ticketId !== id),
    post: (w.post ?? []).map((p) => (p.ticketId === id ? { ...p, ticketId: undefined, status: 'gearchiveerd' as const } : p)),
  };
}
