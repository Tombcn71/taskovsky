'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { useWorkspace } from '../../lib/store';
import type { AgreementGroup } from '../../lib/types';
import { AGREEMENT_LABELS, langLabel } from '../../lib/customers';
import { t } from '../../lib/i18n';
import CustomerForm from '../../components/CustomerForm';
import AgreementForm from '../../components/AgreementForm';
import FileLink from '../../components/FileLink';
import { ClientForm, TaskForm, TicketForm } from '../../components/forms';
import TicketRow from '../../components/TicketRow';
import { byUrgency } from '../../lib/urgency';
import { useConfirm, useToast } from '../../components/feedback';
import { token } from '../../lib/tickets';
import { Done, Empty, Modal, PageHead, StartCard, StatusPill, formatDate } from '../../components/ui';
import { COUNTRIES, countryOf, showIban } from '@/lib/vat';
type Tab = 'werk' | 'documenten' | 'overeenkomsten' | 'post' | 'gegevens';

export default function Klantkaart() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { ws, space, update, isOwner, customerFor } = useWorkspace();
  const confirm = useConfirm();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>('werk');
  const [modal, setModal] = useState<'' | 'bewerken' | 'project' | 'ticket' | 'taak' | AgreementGroup>('');
  const [forProject, setForProject] = useState('');
  const [filter, setFilter] = useState('');
  const [q, setQ] = useState('');

  const c = ws.customers.find((x) => x.id === id);
  if (!c) return <Empty>{t('Klant niet gevonden.')}</Empty>;

  const projects = ws.clients.filter((p) => p.customerId === id);
  const pids = new Set(projects.map((p) => p.id));
  // alles van deze klant: rechtstreeks gekoppeld of via een project
  const tickets = ws.tickets.filter((x) => customerFor(x)?.id === id);
  const tasks = ws.tasks.filter((x) => customerFor(x)?.id === id);
  const docs = ws.docs.filter((d) => customerFor(d)?.id === id);
  const agreements = ws.agreements.filter((a) => a.customerId === id);
  const posts = (ws.post ?? []).filter((x) => x.customerId === id);
  // arbeidsovereenkomsten alleen voor wie daar rechten voor heeft (voorlopig: de eigenaar)
  const visible = (g: AgreementGroup) =>
    agreements
      .filter((a) => a.group === g && (a.type !== 'arbeid' || isOwner))
      .filter((a) => (!filter || a.type === filter) && `${a.title} ${a.subject}`.toLowerCase().includes(q.toLowerCase()));

  function portal() {
    if (!c) return;
    const tok = c.portalToken ?? token();
    if (!c.portalToken) update((w) => ({ ...w, customers: (w.customers ?? []).map((x) => (x.id === id ? { ...x, portalToken: tok } : x)) }));
    const url = `${window.location.origin}/portaal/${tok}`;
    navigator.clipboard
      .writeText(url)
      .then(() => toast(t('Link naar het klantportaal gekopieerd')))
      .catch(() => toast(url));
  }

  async function remove() {
    if (!c) return;
    if (!(await confirm({ title: t('Klant verwijderen'), text: t('{name} verwijderen? Projecten blijven bestaan, zonder klant.', { name: c.name }), danger: true }))) return;
    update(
      (w) => ({
        ...w,
        customers: (w.customers ?? []).filter((x) => x.id !== id),
        agreements: (w.agreements ?? []).filter((a) => a.customerId !== id),
        clients: w.clients.map((p) => (p.customerId === id ? { ...p, customerId: undefined } : p)),
      }),
      `Klant verwijderd: ${c.name}`,
    );
    router.push('/app/klanten');
  }

  async function removeAgreement(aid: string, title: string) {
    if (!(await confirm({ title: t('Overeenkomst verwijderen'), text: title, danger: true }))) return;
    update((w) => ({ ...w, agreements: (w.agreements ?? []).filter((a) => a.id !== aid) }), `Overeenkomst verwijderd: ${title}`);
  }

  const agreementList = (g: AgreementGroup) => {
    const list = visible(g);
    return list.length === 0 ? (
      <Empty>{t('Nog geen overeenkomsten.')}</Empty>
    ) : (
      <ul className="tk-list">
        {list.map((a) => (
          <li key={a.id}>
            <div>
              <strong>{a.title}</strong>
              <small>
                {t(AGREEMENT_LABELS[a.type] ?? a.type)}
                {a.subject && ` · ${a.subject}`}
                {a.employee && ` · ${a.employee}`} · {a.signedAt ? formatDate(a.signedAt) : t('geen datum')}
                {a.quoteId && ` · ${t('uit offerte')}`}
              </small>
            </div>
            <div className="tk-actions">
              {a.file && <FileLink file={a.file} />}
              {a.quoteId && (ws.quotes ?? []).find((q) => q.id === a.quoteId)?.token && (
                <a className="tk-btn" href={`/offerte/${(ws.quotes ?? []).find((q) => q.id === a.quoteId)?.token}`} target="_blank" rel="noreferrer">
                  {t('Bekijken')}
                </a>
              )}
              <button className="tk-btn danger" onClick={() => removeAgreement(a.id, a.title)} aria-label={t('Verwijderen')}>
                ×
              </button>
            </div>
          </li>
        ))}
      </ul>
    );
  };

  return (
    <>
      <Link href="/app/klanten" className="tk-back">
        {t('← Klanten')}
      </Link>
      <PageHead
        title={c.name}
        space={space?.name}
        sub={[t(c.kind === 'bedrijf' ? 'Bedrijf' : 'Particulier'), c.contact, c.city, `${t('Taal')}: ${t(langLabel(c.language))}`].filter(Boolean).join(' · ')}
        action={
          <div className="tk-actions">
            <button className="tk-btn" onClick={() => setModal('bewerken')}>
              {t('Bewerken')}
            </button>
            <button className="tk-btn" onClick={portal}>
              {t('Klantportaal')}
            </button>
          </div>
        }
      />

      <div className="tk-tabs">
        {(['werk', 'documenten', 'overeenkomsten', 'post', 'gegevens'] as Tab[]).map((x) => (
          <button key={x} className={tab === x ? 'active' : ''} onClick={() => setTab(x)}>
            {x === 'werk'
              ? t('Werk ({n})', { n: projects.length })
              : x === 'documenten'
                ? t('Documenten ({n})', { n: docs.length })
                : x === 'overeenkomsten'
                  ? t('Overeenkomsten ({n})', { n: agreements.length })
                  : x === 'post'
                    ? t('Post ({n})', { n: posts.length })
                    : t('Gegevens')}
          </button>
        ))}
      </div>

      {tab === 'werk' && (
        <>
          <div className="tk-actions tk-docs-head">
            <button className="tk-btn primary" onClick={() => { setForProject(''); setModal('ticket'); }}>
              {t('+ Ticket')}
            </button>
            <button className="tk-btn" onClick={() => { setForProject(''); setModal('taak'); }}>
              {t('+ Taak')}
            </button>
            <button className="tk-btn" onClick={() => setModal('project')}>
              {t('+ Project')}
            </button>
          </div>
          {[...projects.map((p) => ({ key: p.id, name: p.name, project: p })), { key: '', name: t('Zonder project'), project: undefined }].map((g) => {
            const gt = tickets.filter((x) => (g.project ? x.clientId === g.project.id : !x.clientId || !pids.has(x.clientId)));
            const gk = tasks.filter((x) => (g.project ? x.clientId === g.project.id : !x.clientId || !pids.has(x.clientId)));
            if (!g.project && gt.length === 0 && gk.length === 0) return null;
            return (
              <section key={g.key || 'none'} className="tk-card tk-project-block">
                <header className="tk-pane-head">
                  <h2>
                    {g.project ? <Link href={`/app/projecten/${g.project.id}`}>{g.name}</Link> : g.name}
                  </h2>
                  {g.project && (
                    <div className="tk-actions">
                      <button className="tk-link" onClick={() => { setForProject(g.project!.id); setModal('ticket'); }}>
                        {t('+ Ticket')}
                      </button>
                      <button className="tk-link" onClick={() => { setForProject(g.project!.id); setModal('taak'); }}>
                        {t('+ Taak')}
                      </button>
                    </div>
                  )}
                </header>
                {gt.length === 0 && gk.length === 0 && <p className="tk-muted">{t('Nog geen tickets of taken.')}</p>}
                {gt.length > 0 && (
                  <ul className="tk-list">
                    {[...gt].sort(byUrgency).map((x) => (
                      <TicketRow key={x.id} ticket={x} showCustomer={false} />
                    ))}
                  </ul>
                )}
                {gk.length > 0 && (
                  <ul className="tk-list tk-task-lines">
                    {gk.map((x) => (
                      <li key={x.id}>
                        <div>
                          <strong>
                            {x.status === 'klaar' ? '✓ ' : ''}
                            {x.title}
                          </strong>
                          <small>{t('Taak')} · {x.deadline ? formatDate(x.deadline) : t('geen deadline')}</small>
                        </div>
                        <StatusPill status={x.status} />
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
          {projects.length === 0 && tickets.length === 0 && tasks.length === 0 && <StartCard title={t('Nog geen werk voor deze klant')} text={t('Maak een ticket, een taak of een project voor deze klant.')} />}
        </>
      )}

      {tab === 'documenten' && (ws.quotes ?? []).some((q) => q.customerId === id) && (
        <section className="tk-card">
          <h2>{t('Offertes')}</h2>
          <ul className="tk-list">
            {(ws.quotes ?? [])
              .filter((q) => q.customerId === id)
              .map((q) => (
                <li key={q.id}>
                  <Link href={`/app/offertes/${q.id}`}>
                    <strong>
                      {q.number} · {q.title}
                    </strong>
                    <small>{formatDate(q.createdAt)}</small>
                  </Link>
                  {q.status === 'geaccepteerd' ? <Done>{t('Geaccepteerd')}</Done> : <span className="tk-pill s-bezig">{t(q.status === 'verzonden' ? 'Verzonden' : 'Concept')}</span>}
                </li>
              ))}
          </ul>
        </section>
      )}
      {tab === 'documenten' && (
        <section className="tk-card">
          {docs.length === 0 ? (
            <Empty>{t('Nog geen documenten voor deze klant.')}</Empty>
          ) : (
            <ul className="tk-list">
              {docs.map((d) => (
                <li key={d.id}>
                  <Link href={`/app/documenten/${d.id}`}>
                    <strong>{ws.templates.find((x) => x.id === d.templateId)?.name ?? t('Document')}</strong>
                    <small>
                      {t(d.kind === 'brief' ? 'Brief' : 'Contract')} · {formatDate(d.createdAt)}
                    </small>
                  </Link>
                  {d.status === 'goedgekeurd' ? <Done>{t('Goedgekeurd')}</Done> : <span className="tk-pill s-bezig">{t('Concept')}</span>}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {tab === 'post' && (
        <section className="tk-card">
          {posts.length === 0 ? (
            <Empty>{t('Nog geen post van deze klant.')}</Empty>
          ) : (
            <ul className="tk-list">
              {posts.map((x) => (
                <li key={x.id}>
                  <Link href={`/app/secretariaat/${x.id}`}>
                    <strong>{x.subject || x.file.name}</strong>
                    <small>{[x.sender, x.reference, x.letterDate && formatDate(x.letterDate)].filter(Boolean).join(' · ')}</small>
                  </Link>
                  {x.status === 'ticket' ? <span className="tk-pill s-bezig">{t('Ticket')}</span> : x.status === 'gearchiveerd' ? <span className="tk-pill s-klaar">{t('Gearchiveerd')}</span> : <span className="tk-pill s-open">{t('Nieuw')}</span>}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {tab === 'overeenkomsten' && (
        <>
          <div className="tk-filters">
            <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label={t('Soort')}>
              <option value="">{t('Alle soorten')}</option>
              {Object.entries(AGREEMENT_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {t(v)}
                </option>
              ))}
            </select>
            <input className="tk-search" placeholder={t('Zoek op naam of onderwerp')} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <section className="tk-card">
            <header className="tk-pane-head">
              <h2>{t('Overeenkomsten met {org}', { org: space?.name ?? '' })}</h2>
              <button className="tk-btn" onClick={() => setModal('kantoor')}>
                {t('+ Toevoegen')}
              </button>
            </header>
            {agreementList('kantoor')}
          </section>
          <section className="tk-card">
            <header className="tk-pane-head">
              <h2>{t('Overige overeenkomsten')}</h2>
              <button className="tk-btn" onClick={() => setModal('overig')}>
                {t('+ Toevoegen')}
              </button>
            </header>
            {agreementList('overig')}
          </section>
        </>
      )}

      {tab === 'gegevens' && (
        <section className="tk-card">
          <dl className="tk-dl">
            <dt>{t('Contactpersoon')}</dt>
            <dd>{c.contact || '—'}</dd>
            <dt>{t('E-mail')}</dt>
            <dd>{c.email || '—'}</dd>
            <dt>{t('Telefoon')}</dt>
            <dd>{c.phone || '—'}</dd>
            <dt>{t('Adres')}</dt>
            <dd>{[c.address, `${c.postcode} ${c.city}`.trim()].filter(Boolean).join(', ') || '—'}</dd>
            {c.kind === 'bedrijf' && (
              <>
                <dt>{t('KvK-nummer')}</dt>
                <dd>{c.kvk || '—'}</dd>
              </>
            )}
            <dt>{t('IBAN')}</dt>
            <dd>{c.iban ? showIban(c.iban) : '—'}</dd>
            <dt>{t('Land')}</dt>
            <dd>{t(COUNTRIES.find((x) => x.code === countryOf(c.country))?.name ?? 'Nederland')}</dd>
            <dt>{t('Btw-identificatienummer')}</dt>
            <dd>{c.vatIdentificationNumber || '—'}</dd>
            {ws.taxIdsVisible !== false && c.kind === 'bedrijf' && countryOf(c.country) === 'NL' && (
              <>
                <dt>{t('Omzetbelastingnummer')}</dt>
                <dd>{c.vatTaxNumber || '—'}</dd>
              </>
            )}
            {ws.taxIdsVisible !== false && c.kind === 'particulier' && (
              <>
                <dt>{t('BSN')}</dt>
                <dd>{c.bsn || '—'}</dd>
              </>
            )}
            <dt>{t('Voorkeurstaal')}</dt>
            <dd>{t(langLabel(c.language))}</dd>
            <dt>{t('Notities')}</dt>
            <dd>{c.notes || '—'}</dd>
          </dl>
          <div className="tk-actions">
            <button className="tk-btn" onClick={() => setModal('bewerken')}>
              {t('Bewerken')}
            </button>
            <button className="tk-btn danger" onClick={remove}>
              {t('Verwijderen')}
            </button>
          </div>
        </section>
      )}

      <Modal open={modal === 'bewerken'} title={t('Klant bewerken')} onClose={() => setModal('')}>
        <CustomerForm initial={c} onDone={() => setModal('')} />
      </Modal>
      <Modal open={modal === 'ticket'} title={t('Nieuw ticket')} onClose={() => setModal('')}>
        {modal === 'ticket' && <TicketForm customerId={c.id} clientId={forProject || undefined} onDone={(tid) => router.push(`/app/tickets/${tid}`)} />}
      </Modal>
      <Modal open={modal === 'taak'} title={t('Nieuwe taak')} onClose={() => setModal('')}>
        {modal === 'taak' && <TaskForm customerId={c.id} clientId={forProject || undefined} onDone={() => setModal('')} />}
      </Modal>
      <Modal open={modal === 'project'} title={t('Nieuw project')} onClose={() => setModal('')}>
        <ClientForm customerId={c.id} onDone={(pid) => router.push(`/app/projecten/${pid}`)} />
      </Modal>
      <Modal open={modal === 'kantoor' || modal === 'overig'} title={t('Overeenkomst toevoegen')} onClose={() => setModal('')}>
        {(modal === 'kantoor' || modal === 'overig') && <AgreementForm customerId={c.id} group={modal} onDone={() => setModal('')} />}
      </Modal>
    </>
  );
}
