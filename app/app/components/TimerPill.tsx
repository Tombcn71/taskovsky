'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { useStore } from '../lib/store';
import { t } from '../lib/i18n';
import { DEFAULT_REMINDER, booked, dayPlan, dayStr, entryMinutes, fmtClock, fmtMin, itemHref, itemLabel } from '../lib/time';
import { useNow } from './TimeTracker';
import { useToast } from './feedback';

const NEUTRAL = 'Je hebt vandaag nog {left} niet geboekt. Vul je tijd aan voordat je stopt.';
const HUMOR = [
  'Er zijn vandaag {left} spoorloos verdwenen. Weet jij waar ze zijn?',
  'Je urenregistratie mist {left}. De koffieautomaat telt niet als ticket.',
  'Nog {left} te boeken. Je toekomstige zelf zegt alvast dankjewel.',
];

/** Lopende timer rechtsboven + de dagelijkse privéherinnering (punt 3). */
export default function TimerPill() {
  const { ws, update } = useStore();
  const toast = useToast();
  const me = ws?.members.find((m) => m.id === ws.currentUserId);
  const running = ws?.timeEntries?.find((e) => e.memberId === me?.id && e.running);
  const now = useNow(running ? 1000 : 20000);

  // herinnering: één keer per dag, kort voor het einde van de werkdag, alleen als er tijd ontbreekt
  useEffect(() => {
    if (!ws || !me) return;
    const r = me.reminder ?? DEFAULT_REMINDER;
    if (!r.enabled) return;
    const today = dayStr();
    const plan = dayPlan(me, today);
    if (!plan) return; // vrije dag
    const [h, m] = plan.to.split(':').map(Number);
    const end = new Date();
    end.setHours(h, m, 0, 0);
    const moment = end.getTime() - r.minutesBefore * 60000;
    if (now < moment || now > end.getTime() + 2 * 3600000) return;
    const key = `tk-reminder-${me.id}-${today}`;
    try {
      if (localStorage.getItem(key)) return;
    } catch {}
    const left = plan.minutes - booked(ws.timeEntries ?? [], me.id, today, now);
    if (left <= 5) return;
    const text = r.humor ? HUMOR[new Date().getDate() % HUMOR.length] : NEUTRAL;
    toast(t(text, { left: fmtMin(left) }), 'info');
    try {
      localStorage.setItem(key, '1');
    } catch {}
  }, [ws, me, now, toast]);

  if (!ws || !running) return null;

  function stop() {
    if (!running) return;
    const minutes = Math.max(1, Math.round(entryMinutes(running)));
    update((w) => ({ ...w, timeEntries: (w.timeEntries ?? []).map((e) => (e.id === running.id ? { ...e, running: undefined, startedAt: undefined, minutes } : e)) }), `Tijd geboekt: ${fmtMin(minutes)}`);
  }

  return (
    <div className="tk-timer-pill">
      <span className="tk-timer-dot" aria-hidden="true" />
      <Link href={itemHref(running, ws)} title={itemLabel(ws, running)}>
        {fmtClock(entryMinutes(running, now))} · {itemLabel(ws, running)}
      </Link>
      <button onClick={stop} aria-label={t('Stop')}>
        ■
      </button>
    </div>
  );
}
