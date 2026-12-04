import type { Agreement, Client, Customer, Doc, Quote, TimeEntry, LogEntry, Member, Space, Task, Template, Ticket } from '@/app/app/lib/types';

/** Wijzigingen die de app naar de server stuurt (alleen wat veranderd is). */
export interface Collection<T> {
  upsert: T[];
  delete: string[];
}

export interface Changes {
  orgName?: string;
  members?: Collection<Member>;
  spaces?: Collection<Space>;
  clients?: Collection<Client>;
  customers?: Collection<Customer>;
  agreements?: Collection<Agreement>;
  timeEntries?: Collection<TimeEntry>;
  quotes?: Collection<Quote>;
  tasks?: Collection<Task>;
  tickets?: Collection<Ticket>;
  templates?: Collection<Template>;
  docs?: Collection<Doc>;
  log?: LogEntry[];
}
