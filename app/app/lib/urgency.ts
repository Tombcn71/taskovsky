import type { Ticket } from './types';

const DAY = 86400000;
const today = () => new Date(new Date().toDateString()).getTime();

/** Dagen tot de termijn (negatief = te laat), of null zonder termijn. */
export function daysLeft(t: Pick<Ticket, 'dueDate'>) {
  if (!t.dueDate) return null;
  return Math.round((new Date(`${t.dueDate}T00:00:00`).getTime() - today()) / DAY);
}

/** Urgent: prioriteit hoog, of de termijn loopt binnen 3 dagen af of is verlopen. */
export function isUrgent(t: Ticket) {
  if (t.status === 'afgehandeld') return false;
  const d = daysLeft(t);
  return t.priority === 'hoog' || (d !== null && d <= 3);
}

export const isNew = (t: Ticket) => !t.seenAt && t.status !== 'afgehandeld';

/** Volgorde: urgent, dan nieuw, dan op termijn, dan nieuwste eerst. */
export function byUrgency(a: Ticket, b: Ticket) {
  const score = (t: Ticket) => (isUrgent(t) ? 0 : isNew(t) ? 1 : 2);
  if (score(a) !== score(b)) return score(a) - score(b);
  const da = daysLeft(a) ?? 9999;
  const db = daysLeft(b) ?? 9999;
  if (da !== db) return da - db;
  return b.createdAt.localeCompare(a.createdAt);
}

/** "AI-datum" DD-MM-JJJJ → JJJJ-MM-DD */
export function isoFromNl(v?: string) {
  const m = v?.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
  return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : undefined;
}
