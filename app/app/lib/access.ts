import type { Member, Workspace } from './types';

/**
 * Wat mag deze medewerker zien? De eigenaar alles. Anderen alleen de spaces die aan hen zijn toegekend,
 * en binnen een space alleen de gekozen klanten als er een keuze is gemaakt (member.limits).
 * Wordt op de server toegepast (de rest gaat niet eens naar de browser) en in de app zelf.
 */
export function restrictWorkspace(w: Workspace, me: Member | undefined): Workspace {
  if (!me || me.role === 'eigenaar') return w;
  const spaceIds = new Set(w.spaces.filter((s) => s.memberIds.includes(me.id)).map((s) => s.id));
  const limits = me.limits ?? {};
  const limited = Object.keys(limits).some((id) => spaceIds.has(id));
  const may = (spaceId: string, customerId?: string) => spaceIds.has(spaceId) && (!limits[spaceId] || Boolean(customerId && limits[spaceId].includes(customerId)));

  const customers = (w.customers ?? []).filter((c) => may(c.spaceId, c.id));
  const customerIds = new Set(customers.map((c) => c.id));
  const clients = w.clients.filter((p) => may(p.spaceId, p.customerId));
  const projectIds = new Set(clients.map((p) => p.id));
  // een ticket of taak hoort bij een klant of bij een project; zonder beide (bijv. uit de mail) alleen als er geen klantbeperking is
  const visible = (x: { customerId?: string; clientId?: string }) => (x.customerId ? customerIds.has(x.customerId) : x.clientId ? projectIds.has(x.clientId) : !limited && spaceIds.size > 0);

  const tickets = w.tickets.filter(visible);
  const ticketIds = new Set(tickets.map((x) => x.id));
  const tasks = w.tasks.filter((x) => (x.ticketId ? ticketIds.has(x.ticketId) : visible(x)));
  return {
    ...w,
    customers,
    clients,
    tickets,
    tasks,
    docs: (w.docs ?? []).filter((d) => may(d.spaceId, d.customerId ?? w.clients.find((p) => p.id === d.clientId)?.customerId)),
    post: (w.post ?? []).filter((p) => may(p.spaceId, p.customerId)),
    quotes: (w.quotes ?? []).filter((q) => may(q.spaceId, q.customerId)),
    agreements: (w.agreements ?? []).filter((a) => customerIds.has(a.customerId)),
    timeEntries: (w.timeEntries ?? []).filter((e) => e.memberId === me.id || (e.ticketId ? ticketIds.has(e.ticketId) : true)),
  };
}
