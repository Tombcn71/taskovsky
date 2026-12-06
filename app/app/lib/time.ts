import type { DaySchedule, Member, TimeEntry, WeekSchedule, Workspace } from './types';

/** Standaardrooster: ma–vr 09:00–17:00 met 30 minuten pauze. */
export const DEFAULT_SCHEDULE: WeekSchedule = Object.fromEntries(['1', '2', '3', '4', '5'].map((d) => [d, { from: '09:00', to: '17:00', pause: 30 }]));
export const DEFAULT_REMINDER = { enabled: true, minutesBefore: 30, humor: false };

export const pad = (n: number) => String(n).padStart(2, '0');
/** Vandaag als JJJJ-MM-DD (lokale tijd). */
export const dayStr = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

/** Rooster van een medewerker op een datum (afwijking gaat voor). null = vrij. */
export function dayPlan(member: Member | undefined, date: string): (DaySchedule & { minutes: number }) | null {
  const ex = member?.exceptions?.find((x) => x.date === date);
  if (ex?.off) return null;
  const weekday = String(new Date(`${date}T12:00:00`).getDay());
  const base = (member?.schedule ?? DEFAULT_SCHEDULE)[weekday];
  const s = ex && ex.from && ex.to ? { from: ex.from, to: ex.to, pause: ex.pause ?? 0 } : base;
  if (!s) return null;
  return { ...s, minutes: Math.max(0, toMin(s.to) - toMin(s.from) - (s.pause || 0)) };
}

/** Minuten van een boeking; een lopende timer telt tot nu. */
export const entryMinutes = (e: TimeEntry, now = Date.now()) => e.minutes + (e.running && e.startedAt ? Math.max(0, (now - new Date(e.startedAt).getTime()) / 60000) : 0);

export const booked = (entries: TimeEntry[], memberId: string, date: string, now = Date.now()) =>
  entries.filter((e) => e.memberId === memberId && e.date === date).reduce((sum, e) => sum + entryMinutes(e, now), 0);

/** Klok met seconden voor een lopende timer: 1,5 → "0:01:30". */
export const fmtClock = (m: number) => {
  const s = Math.max(0, Math.floor(m * 60));
  return `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
};

/** 125 → "2:05" */
export const fmtMin = (m: number) => `${Math.floor(Math.round(m) / 60)}:${pad(Math.round(m) % 60)}`;

/** "1:30", "90" of "1,5" → minuten */
export function parseDuration(v: string): number {
  const s = v.trim().replace(',', '.');
  if (/^\d+:\d{1,2}$/.test(s)) return toMin(s);
  if (/^\d*\.\d+$/.test(s)) return Math.round(Number(s) * 60);
  if (/^\d+$/.test(s)) return Number(s);
  return 0;
}

/** Mag dit ticket dicht? Er moet tijd op staan en er mag geen timer meer lopen (punt 3). */
export function closeBlock(ws: Workspace, ticketId: string): '' | 'running' | 'notime' {
  const entries = (ws.timeEntries ?? []).filter((e) => e.ticketId === ticketId);
  if (entries.some((e) => e.running)) return 'running';
  if (!entries.some((e) => e.minutes > 0)) return 'notime';
  return '';
}

/** Omschrijving van het item waar een boeking op staat. */
export function itemLabel(ws: Workspace, e: Pick<TimeEntry, 'ticketId' | 'taskId'>) {
  if (e.ticketId) return ws.tickets.find((x) => x.id === e.ticketId)?.subject ?? '—';
  if (e.taskId) return ws.tasks.find((x) => x.id === e.taskId)?.title ?? '—';
  return '—';
}

export const itemHref = (e: Pick<TimeEntry, 'ticketId' | 'taskId'>, ws: Workspace) =>
  e.ticketId ? `/app/tickets/${e.ticketId}` : e.taskId ? `/app/projecten/${ws.tasks.find((x) => x.id === e.taskId)?.clientId ?? ''}` : '/app/tijd';
