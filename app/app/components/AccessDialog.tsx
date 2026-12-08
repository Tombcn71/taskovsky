'use client';

import { useState } from 'react';
import { useStore, useWorkspace } from '../lib/store';
import type { Member } from '../lib/types';
import { t } from '../lib/i18n';
import { Modal } from './ui';
import { useToast } from './feedback';

/** De eigenaar bepaalt per medewerker welke spaces en (optioneel) welke klanten daarin. */
export default function AccessDialog({ member, onClose }: { member: Member; onClose: () => void }) {
  const { ws: all } = useStore();
  const { update } = useWorkspace();
  const toast = useToast();
  const [spaces, setSpaces] = useState<string[]>(() => (all?.spaces ?? []).filter((s) => s.memberIds.includes(member.id)).map((s) => s.id));
  const [limits, setLimits] = useState<Record<string, string[]>>(member.limits ?? {});
  if (!all) return null;

  const toggleSpace = (id: string) => setSpaces((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  const setAll = (id: string, everyone: boolean) =>
    setLimits((l) => {
      const next = { ...l };
      if (everyone) delete next[id];
      else next[id] = next[id] ?? [];
      return next;
    });
  const toggleCustomer = (space: string, id: string) => setLimits((l) => ({ ...l, [space]: l[space].includes(id) ? l[space].filter((x) => x !== id) : [...l[space], id] }));

  function save() {
    const kept = Object.fromEntries(Object.entries(limits).filter(([id]) => spaces.includes(id)));
    update(
      (w) => ({
        ...w,
        members: w.members.map((m) => (m.id === member.id ? { ...m, limits: Object.keys(kept).length ? kept : undefined } : m)),
        spaces: w.spaces.map((s) => {
          const has = s.memberIds.includes(member.id);
          const should = spaces.includes(s.id);
          return has === should ? s : { ...s, memberIds: should ? [...s.memberIds, member.id] : s.memberIds.filter((x) => x !== member.id) };
        }),
      }),
      `Toegang aangepast: ${member.name}`,
    );
    toast(t('Opgeslagen'));
    onClose();
  }

  return (
    <Modal open title={t('Toegang van {name}', { name: member.name })} onClose={onClose}>
      <p className="tk-muted">{t('Binnen een toegekende space en klant mag de medewerker alles doen.')}</p>
      <ul className="tk-access-list">
        {all.spaces.map((s) => {
          const customers = (all.customers ?? []).filter((c) => c.spaceId === s.id);
          const on = spaces.includes(s.id);
          return (
            <li key={s.id}>
              <label className="tk-check">
                <input type="checkbox" checked={on} onChange={() => toggleSpace(s.id)} />
                <strong>{s.name}</strong>
              </label>
              {on && (
                <div className="tk-access-customers">
                  <select value={limits[s.id] ? 'some' : 'all'} onChange={(e) => setAll(s.id, e.target.value === 'all')} aria-label={t('Klanten')}>
                    <option value="all">{t('Alle klanten')}</option>
                    <option value="some">{t('Alleen gekozen klanten')}</option>
                  </select>
                  {limits[s.id] &&
                    (customers.length === 0 ? (
                      <p className="tk-muted">{t('Deze space heeft nog geen klanten.')}</p>
                    ) : (
                      customers.map((c) => (
                        <label key={c.id} className="tk-check">
                          <input type="checkbox" checked={limits[s.id].includes(c.id)} onChange={() => toggleCustomer(s.id, c.id)} />
                          <span>{c.name}</span>
                        </label>
                      ))
                    ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <div className="tk-actions">
        <button className="tk-btn primary" onClick={save}>
          {t('Opslaan')}
        </button>
      </div>
    </Modal>
  );
}
