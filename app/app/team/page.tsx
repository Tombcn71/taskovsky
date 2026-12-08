'use client';

import { useState, type FormEvent } from 'react';
import { useWorkspace } from '../lib/store';
import type { Role } from '../lib/types';
import { PageHead } from '../components/ui';
import { t } from '../lib/i18n';
import { CLERK_ON } from '@/lib/clerk-config';
import { useConfirm, useToast } from '../components/feedback';
import AccessDialog from '../components/AccessDialog';

export default function Team() {
  const { ws, me, update, uid } = useWorkspace();
  const toast = useToast();
  const confirm = useConfirm();
    const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<Role>('medewerker');
  const [accessFor, setAccessFor] = useState('');
  const isOwner = me.role === 'eigenaar';

  async function invite(e: FormEvent) {
    e.preventDefault();
    if (ws.members.some((m) => m.email.toLowerCase() === email.toLowerCase())) return toast(t('Dit e-mailadres is al lid of uitgenodigd.'), 'error');
    if (CLERK_ON) {
      const res = await fetch('/api/team/invite', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, role }) });
      if (!res.ok) return toast(((await res.json().catch(() => ({}))) as { error?: string }).error ?? t('Uitnodigen is niet gelukt.'), 'error');
      toast(t('Uitnodiging verstuurd naar {email}', { email }));
    }
    update(
      (w) => {
        const id = uid();
        // een nieuwe medewerker krijgt meteen toegang tot alle ruimtes van het kantoor
        return { ...w, members: [...w.members, { id, name, email, role, status: 'uitgenodigd' }], spaces: w.spaces.map((sp) => ({ ...sp, memberIds: [...sp.memberIds, id] })) };
      },
      `${name} uitgenodigd als ${role}`,
    );
    setEmail('');
    setName('');
  }

  function setMemberRole(id: string, r: Role) {
    update((w) => ({ ...w, members: w.members.map((m) => (m.id === id ? { ...m, role: r } : m)) }), 'Rol gewijzigd');
  }

  async function removeMember(id: string) {
    const m = ws.members.find((x) => x.id === id);
    if (!m) return;
    if (!(await confirm({ title: t('Uit het team verwijderen'), text: t('{name} verwijderen uit het team?', { name: m.name }), danger: true }))) return;
    update((w) => ({ ...w, members: w.members.filter((x) => x.id !== id) }), `${m.name} verwijderd uit het team`);
  }

  return (
    <>
      <PageHead title={t('Team')} sub={t('Medewerkers van {org}', { org: ws.orgName })} />

      {isOwner && (
        <section className="tk-card">
          <h2>{t('Medewerker uitnodigen')}</h2>
          <form className="tk-invite" onSubmit={invite}>
            <input placeholder={t('Naam')} value={name} onChange={(e) => setName(e.target.value)} required />
            <input type="email" placeholder={t('naam@kantoor.nl')} value={email} onChange={(e) => setEmail(e.target.value)} required />
            <select value={role} onChange={(e) => setRole(e.target.value as Role)} aria-label={t('Rol')}>
              <option value="medewerker">{t('Medewerker')}</option>
              <option value="eigenaar">{t('Eigenaar')}</option>
            </select>
            <button className="tk-btn primary">{t('Uitnodigen')}</button>
          </form>
          {!CLERK_ON && (
            <p className="tk-note">
              {t('Prototype: er wordt geen mail verstuurd. De medewerker kan inloggen met het uitgenodigde e-mailadres (uitloggen → inloggen).')}
            </p>
          )}
        </section>
      )}

      <section className="tk-card">
        <ul className="tk-list">
          {ws.members.map((m) => (
            <li key={m.id}>
              <div className="tk-member">
                <span className="tk-avatar">{m.name.slice(0, 1).toUpperCase()}</span>
                <div>
                  <strong>
                    {m.name} {m.id === me.id && <small>{t('(jij)')}</small>}
                  </strong>
                  <small>{m.email}</small>
                </div>
              </div>
              <div className="tk-actions tk-row-actions">
                {m.status === 'uitgenodigd' && <span className="tk-pill s-bezig">{t('Uitgenodigd')}</span>}
                {isOwner && m.id !== me.id ? (
                  <>
                    <select value={m.role} onChange={(e) => setMemberRole(m.id, e.target.value as Role)} aria-label={t('Rol')}>
                      <option value="medewerker">{t('Medewerker')}</option>
                      <option value="eigenaar">{t('Eigenaar')}</option>
                    </select>
                    {m.role !== 'eigenaar' && (
                      <button className="tk-btn" onClick={() => setAccessFor(m.id)}>
                        {t('Toegang')}
                      </button>
                    )}
                    <button className="tk-btn danger" onClick={() => removeMember(m.id)}>
                      ×
                    </button>
                  </>
                ) : (
                  <span className="tk-pill">{t(m.role)}</span>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>
      {accessFor && ws.members.find((m) => m.id === accessFor) && <AccessDialog member={ws.members.find((m) => m.id === accessFor)!} onClose={() => setAccessFor('')} />}
    </>
  );
}
