'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { useStore, useWorkspace } from '../lib/store';
import type { DaySchedule, Member, ScheduleException, TimeEntry } from '../lib/types';
import { dateLocale, t } from '../lib/i18n';
import { DEFAULT_REMINDER, DEFAULT_SCHEDULE, booked, dayPlan, dayStr, entryMinutes, fmtMin, itemHref, itemLabel, parseDuration } from '../lib/time';
import { useNow } from '../components/TimeTracker';
import { useToast } from '../components/feedback';
import { Empty, PageHead } from '../components/ui';

type Tab = 'mijn' | 'overzicht' | 'rooster';
const WEEKDAYS = ['1', '2', '3', '4', '5', '6', '0'];

/** Maandag van de week met offset (0 = deze week). */
function weekDays(offset: number) {
  const d = new Date();
  const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7) + offset * 7);
  return Array.from({ length: 7 }, (_, i) => dayStr(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i)));
}
const dayName = (date: string, style: 'short' | 'long' = 'short') => new Date(`${date}T12:00:00`).toLocaleDateString(dateLocale(), { weekday: style, day: 'numeric', month: 'short' });
const weekdayName = (wd: string) => new Date(2024, 0, 7 + Number(wd)).toLocaleDateString(dateLocale(), { weekday: 'long' });

export default function Tijd() {
  const { ws: all } = useStore();
  const { ws, me, isOwner, update, uid, memberName } = useWorkspace();
  const toast = useToast();
  const now = useNow();
  const [tab, setTab] = useState<Tab>('mijn');
  const [week, setWeek] = useState(0);
  const [form, setForm] = useState({ item: '', duration: '', date: dayStr(), note: '' });
  const [who, setWho] = useState(me.id);
  const [ex, setEx] = useState<ScheduleException>({ date: dayStr(), off: true, from: '09:00', to: '13:00', pause: 0 });
  if (!all) return null;
  const entries = all.timeEntries ?? [];
  const days = weekDays(week);
  const today = dayStr();

  function add(e: FormEvent) {
    e.preventDefault();
    const minutes = parseDuration(form.duration);
    if (!form.item) return toast(t('Kies een ticket of taak.'), 'error');
    if (minutes <= 0) return toast(t('Vul een duur in, bijv. 1:30 of 45.'), 'error');
    const [kind, id] = form.item.split(':');
    const entry: TimeEntry = { id: uid(), memberId: me.id, ticketId: kind === 'ticket' ? id : undefined, taskId: kind === 'taak' ? id : undefined, date: form.date, minutes, note: form.note.trim() };
    update((w) => ({ ...w, timeEntries: [...(w.timeEntries ?? []), entry] }), `Tijd geboekt: ${fmtMin(minutes)}`);
    setForm({ ...form, duration: '', note: '' });
  }

  const target = all.members.find((m) => m.id === (isOwner ? who : me.id)) ?? me;
  function saveMember(patch: Partial<Member>) {
    update((w) => ({ ...w, members: w.members.map((m) => (m.id === target.id ? { ...m, ...patch } : m)) }), 'Rooster opgeslagen');
  }
  const schedule = target.schedule ?? DEFAULT_SCHEDULE;
  const reminder = target.reminder ?? DEFAULT_REMINDER;
  const setDay = (wd: string, d: DaySchedule | undefined) => {
    const next = { ...schedule };
    if (d) next[wd] = d;
    else delete next[wd];
    saveMember({ schedule: next });
  };

  const weekNav = (
    <div className="tk-week-nav">
      <button className="tk-btn" onClick={() => setWeek(week - 1)} aria-label={t('Vorige week')}>
        ←
      </button>
      <strong>
        {dayName(days[0])} – {dayName(days[6])}
      </strong>
      <button className="tk-btn" onClick={() => setWeek(week + 1)} aria-label={t('Volgende week')} disabled={week >= 0}>
        →
      </button>
      {week !== 0 && (
        <button className="tk-link" onClick={() => setWeek(0)}>
          {t('Deze week')}
        </button>
      )}
    </div>
  );

  return (
    <>
      <PageHead title={t('Tijd')} sub={t('Tijd boeken per ticket of taak en vergelijken met het rooster.')} />
      <div className="tk-tabs">
        {(['mijn', ...(isOwner ? ['overzicht'] : []), 'rooster'] as Tab[]).map((x) => (
          <button key={x} className={tab === x ? 'active' : ''} onClick={() => setTab(x)}>
            {t(x === 'mijn' ? 'Mijn tijd' : x === 'overzicht' ? 'Overzicht' : 'Rooster')}
          </button>
        ))}
      </div>

      {tab === 'mijn' && (
        <>
          <section className="tk-card">
            <h2>{t('Tijd toevoegen')}</h2>
            <form className="tk-time-form" onSubmit={add}>
              <label className="tk-time-item">
                {t('Ticket of taak')}
                <select value={form.item} onChange={(e) => setForm({ ...form, item: e.target.value })}>
                  <option value="">{t('— Kies —')}</option>
                  <optgroup label={t('Tickets')}>
                    {ws.tickets.filter((x) => x.status !== 'afgehandeld').map((x) => (
                      <option key={x.id} value={`ticket:${x.id}`}>
                        {x.subject}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label={t('Taken')}>
                    {ws.tasks.filter((x) => x.status !== 'klaar').map((x) => (
                      <option key={x.id} value={`taak:${x.id}`}>
                        {x.title}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </label>
              <label>
                {t('Duur')}
                <input value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} placeholder="1:30" />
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
          </section>

          {weekNav}
          {days.map((d) => {
            const plan = dayPlan(me, d);
            const mine = entries.filter((e) => e.memberId === me.id && e.date === d);
            const total = booked(entries, me.id, d, now);
            if (!plan && mine.length === 0) return null;
            const diff = total - (plan?.minutes ?? 0);
            return (
              <section key={d} className={d === today ? 'tk-card tk-day today' : 'tk-card tk-day'}>
                <header className="tk-pane-head">
                  <h3>{dayName(d, 'long')}</h3>
                  <span className={plan && diff < -5 && d <= today ? 'tk-day-sum short' : 'tk-day-sum'}>
                    {fmtMin(total)} / {plan ? fmtMin(plan.minutes) : t('vrij')}
                  </span>
                </header>
                {mine.length === 0 ? (
                  <p className="tk-muted">{t('Nog niets geboekt.')}</p>
                ) : (
                  <ul className="tk-list">
                    {mine.map((e) => (
                      <li key={e.id}>
                        <Link href={itemHref(e, all)}>
                          <strong>{itemLabel(all, e)}</strong>
                          <small>{e.note || (e.ticketId ? t('Ticket') : t('Taak'))}</small>
                        </Link>
                        <span>
                          {fmtMin(entryMinutes(e, now))}
                          {e.running && ` · ${t('loopt')}`}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </>
      )}

      {tab === 'overzicht' && isOwner && (
        <>
          {weekNav}
          <section className="tk-card tk-overview">
            <table>
              <thead>
                <tr>
                  <th>{t('Medewerker')}</th>
                  {days.map((d) => (
                    <th key={d}>{dayName(d)}</th>
                  ))}
                  <th>{t('Verschil')}</th>
                </tr>
              </thead>
              <tbody>
                {all.members
                  .filter((m) => m.status === 'actief')
                  .map((m) => {
                    let diffWeek = 0;
                    return (
                      <tr key={m.id}>
                        <td>{memberName(m.id)}</td>
                        {days.map((d) => {
                          const plan = dayPlan(m, d);
                          const b = booked(entries, m.id, d, now);
                          const diff = d <= today ? b - (plan?.minutes ?? 0) : 0;
                          diffWeek += diff;
                          return (
                            <td key={d} className={plan && d <= today && diff < -5 ? 'short' : ''}>
                              {plan || b ? `${fmtMin(b)} / ${plan ? fmtMin(plan.minutes) : '—'}` : '—'}
                            </td>
                          );
                        })}
                        <td className={diffWeek < -5 ? 'short' : 'ok'}>
                          {diffWeek < 0 ? '−' : '+'}
                          {fmtMin(Math.abs(diffWeek))}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
            <p className="tk-note">{t('Geboekte tijd ten opzichte van het rooster, tot en met vandaag. Een verschil blokkeert het sluiten van tickets niet.')}</p>
          </section>
        </>
      )}

      {tab === 'rooster' && (
        <>
          {isOwner && (
            <label className="tk-who">
              {t('Rooster van')}
              <select value={who} onChange={(e) => setWho(e.target.value)}>
                {all.members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <section className="tk-card">
            <h2>{t('Weekrooster')}</h2>
            <div className="tk-schedule">
              {WEEKDAYS.map((wd) => {
                const d = schedule[wd];
                return (
                  <div key={wd} className="tk-schedule-row">
                    <label className="tk-check">
                      <input type="checkbox" checked={Boolean(d)} onChange={(e) => setDay(wd, e.target.checked ? { from: '09:00', to: '17:00', pause: 30 } : undefined)} />
                      <span>{weekdayName(wd)}</span>
                    </label>
                    {d ? (
                      <>
                        <input type="time" value={d.from} onChange={(e) => setDay(wd, { ...d, from: e.target.value })} aria-label={t('Van')} />
                        <input type="time" value={d.to} onChange={(e) => setDay(wd, { ...d, to: e.target.value })} aria-label={t('Tot')} />
                        <label className="tk-pause">
                          {t('Pauze (min)')}
                          <input type="number" min={0} value={d.pause} onChange={(e) => setDay(wd, { ...d, pause: Number(e.target.value) })} />
                        </label>
                      </>
                    ) : (
                      <span className="tk-muted">{t('vrij')}</span>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <section className="tk-card">
            <h2>{t('Afwijkingen')}</h2>
            <div className="tk-schedule-row">
              <input type="date" value={ex.date} onChange={(e) => setEx({ ...ex, date: e.target.value })} aria-label={t('Datum')} />
              <label className="tk-check">
                <input type="checkbox" checked={Boolean(ex.off)} onChange={(e) => setEx({ ...ex, off: e.target.checked })} />
                <span>{t('Vrije dag')}</span>
              </label>
              {!ex.off && (
                <>
                  <input type="time" value={ex.from} onChange={(e) => setEx({ ...ex, from: e.target.value })} aria-label={t('Van')} />
                  <input type="time" value={ex.to} onChange={(e) => setEx({ ...ex, to: e.target.value })} aria-label={t('Tot')} />
                </>
              )}
              <button
                className="tk-btn"
                onClick={() => saveMember({ exceptions: [...(target.exceptions ?? []).filter((x) => x.date !== ex.date), ex].sort((a, b) => a.date.localeCompare(b.date)) })}
              >
                {t('+ Toevoegen')}
              </button>
            </div>
            {(target.exceptions ?? []).length === 0 ? (
              <Empty>{t('Geen afwijkingen.')}</Empty>
            ) : (
              <ul className="tk-list">
                {(target.exceptions ?? []).map((x) => (
                  <li key={x.date}>
                    <span>
                      {dayName(x.date, 'long')} · {x.off ? t('vrij') : `${x.from}–${x.to}`}
                    </span>
                    <button className="tk-btn danger" onClick={() => saveMember({ exceptions: (target.exceptions ?? []).filter((y) => y.date !== x.date) })} aria-label={t('Verwijderen')}>
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {target.id === me.id && (
            <section className="tk-card">
              <h2>{t('Herinnering')}</h2>
              <p className="tk-muted tk-card-sub">{t('Een privémelding vóór het einde van je werkdag als er nog tijd ontbreekt. Op vrije dagen niet.')}</p>
              <div className="tk-schedule-row">
                <label className="tk-check">
                  <input type="checkbox" checked={reminder.enabled} onChange={(e) => saveMember({ reminder: { ...reminder, enabled: e.target.checked } })} />
                  <span>{t('Aan')}</span>
                </label>
                <label className="tk-pause">
                  {t('Minuten vóór einde')}
                  <input type="number" min={5} max={240} value={reminder.minutesBefore} onChange={(e) => saveMember({ reminder: { ...reminder, minutesBefore: Number(e.target.value) } })} />
                </label>
                <label className="tk-check">
                  <input type="checkbox" checked={reminder.humor} onChange={(e) => saveMember({ reminder: { ...reminder, humor: e.target.checked } })} />
                  <span>{t('Met humor')}</span>
                </label>
              </div>
            </section>
          )}
        </>
      )}
    </>
  );
}
