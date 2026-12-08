'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useStore, useWorkspace } from '../lib/store';
import type { TimeEntry } from '../lib/types';
import { t } from '../lib/i18n';
import { dayStr, entryMinutes, fmtClock, fmtMin, itemLabel, parseDuration } from '../lib/time';
import { useConfirm, useToast } from './feedback';
import { formatDate } from './ui';

/** Hook: ververst elke 20 seconden, zodat een lopende timer meetelt. */
export function useNow(ms = 20000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const i = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(i);
  }, [ms]);
  return now;
}

/** Timer en tijdboekingen bij één ticket of één taak. */
export default function TimeTracker({ ticketId, taskId, initialAdding = false }: { ticketId?: string; taskId?: string; initialAdding?: boolean }) {
  const { ws: all } = useStore();
  const { me, isOwner, update, uid, memberName } = useWorkspace();
  const toast = useToast();
  const confirm = useConfirm();
  // een lopende timer tikt elke seconde, anders volstaat elke 20 seconden
  const running = (all?.timeEntries ?? []).some((e) => e.memberId === me.id && e.running);
  const now = useNow(running ? 1000 : 20000);
  const [adding, setAdding] = useState(initialAdding);
  const [form, setForm] = useState({ duration: '', date: dayStr(), note: '' });
  if (!all) return null;

  const entries = (all.timeEntries ?? []).filter((e) => (ticketId ? e.ticketId === ticketId : e.taskId === taskId));
  const total = entries.reduce((s, e) => s + entryMinutes(e, now), 0);
  const mineRunning = (all.timeEntries ?? []).find((e) => e.memberId === me.id && e.running);
  const runningHere = mineRunning && (ticketId ? mineRunning.ticketId === ticketId : mineRunning.taskId === taskId);

  const stopEntry = (e: TimeEntry): TimeEntry => ({ ...e, running: undefined, startedAt: undefined, minutes: Math.max(1, Math.round(entryMinutes(e))) });

  async function start() {
    let list = all!.timeEntries ?? [];
    if (mineRunning) {
      // timer loopt al op een ander item: laten doorlopen of opslaan en hier verder
      const ok = await confirm({
        title: t('Je timer loopt al'),
        text: t('De timer loopt op "{item}". Stoppen en opslaan, en hier verdergaan?', { item: itemLabel(all!, mineRunning) }),
        confirmLabel: t('Opslaan en hier starten'),
      });
      if (!ok) return;
      list = list.map((e) => (e.id === mineRunning.id ? stopEntry(e) : e));
    }
    const entry: TimeEntry = { id: uid(), memberId: me.id, ticketId, taskId, date: dayStr(), minutes: 0, note: '', running: true, startedAt: new Date().toISOString() };
    update((w) => ({ ...w, timeEntries: [...list, entry] }));
  }

  function stop() {
    if (!mineRunning) return;
    const stopped = stopEntry(mineRunning);
    update((w) => ({ ...w, timeEntries: (w.timeEntries ?? []).map((e) => (e.id === stopped.id ? stopped : e)) }), `Tijd geboekt: ${fmtMin(stopped.minutes)}`);
  }

  function add(e: FormEvent) {
    e.preventDefault();
    const minutes = parseDuration(form.duration);
    if (minutes <= 0) return toast(t('Vul een duur in, bijv. 1:30 of 45.'), 'error');
    const entry: TimeEntry = { id: uid(), memberId: me.id, ticketId, taskId, date: form.date || dayStr(), minutes, note: form.note.trim() };
    update((w) => ({ ...w, timeEntries: [...(w.timeEntries ?? []), entry] }), `Tijd geboekt: ${fmtMin(minutes)}`);
    setForm({ duration: '', date: dayStr(), note: '' });
    setAdding(false);
  }

  async function remove(e: TimeEntry) {
    if (!(await confirm({ title: t('Boeking verwijderen'), text: `${fmtMin(entryMinutes(e))} · ${formatDate(e.date)}`, danger: true }))) return;
    update((w) => ({ ...w, timeEntries: (w.timeEntries ?? []).filter((x) => x.id !== e.id) }));
  }

  return (
    <section className="tk-card tk-time" id="tijd">
      <header className="tk-pane-head">
        <h2>
          {t('Tijd')} <span className="tk-time-total">{fmtMin(total)}</span>
        </h2>
        <div className="tk-actions">
          {runningHere ? (
            <button className="tk-btn primary" onClick={stop}>
              ■ {t('Stop')} · {fmtClock(entryMinutes(mineRunning, now))}
            </button>
          ) : (
            <button className="tk-btn outline" onClick={start}>
              ▶ {t('Start')}
            </button>
          )}
          <button className="tk-btn" onClick={() => setAdding(!adding)}>
            {t('+ Tijd toevoegen')}
          </button>
        </div>
      </header>

      {adding && (
        <form className="tk-time-form" onSubmit={add}>
          <label>
            {t('Duur')}
            <input value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} placeholder="1:30" autoFocus />
          </label>
          <label>
            {t('Datum')}
            <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </label>
          <label className="tk-time-note">
            {t('Toelichting (optioneel)')}
            <input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          </label>
          <button className="tk-btn primary">{t('Opslaan')}</button>
        </form>
      )}

      {entries.length > 0 && (
        <ul className="tk-list tk-time-list">
          {[...entries]
            .sort((a, b) => b.date.localeCompare(a.date))
            .map((e) => (
              <li key={e.id}>
                <div className="tk-time-row">
                  <strong>
                    {e.running ? fmtClock(entryMinutes(e, now)) : fmtMin(entryMinutes(e, now))}
                    {e.running && <span className="tk-pill s-bezig">{t('loopt')}</span>}
                  </strong>
                  <span>{formatDate(e.date)}</span>
                  <span>{memberName(e.memberId)}</span>
                  <input
                    className="tk-time-noteinput"
                    key={e.note}
                    defaultValue={e.note}
                    placeholder={t('+ Toelichting')}
                    aria-label={t('Toelichting')}
                    disabled={e.memberId !== me.id && !isOwner}
                    onKeyDown={(k) => k.key === 'Enter' && k.currentTarget.blur()}
                    onBlur={(ev) => {
                      const note = ev.target.value.trim();
                      if (note !== e.note) update((w) => ({ ...w, timeEntries: (w.timeEntries ?? []).map((x) => (x.id === e.id ? { ...x, note } : x)) }), 'Toelichting bij tijd aangepast');
                    }}
                  />
                </div>
                {e.memberId === me.id && !e.running && (
                  <button className="tk-btn danger" onClick={() => remove(e)} aria-label={t('Verwijderen')}>
                    ×
                  </button>
                )}
              </li>
            ))}
        </ul>
      )}
    </section>
  );
}
