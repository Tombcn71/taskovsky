'use client';

import { useEffect, useState } from 'react';
import { useWorkspace } from '../lib/store';
import { dateLocale, t } from '../lib/i18n';
import { CLERK_ON } from '@/lib/clerk-config';

interface Row {
  kind: string;
  memberId: string | null;
  calls: number;
  tokens: number;
}

interface MonthRow {
  month: string;
  calls: number;
  tokens: number;
  euros: number;
  tickets: number;
  letters: number;
}

const LABELS: Record<string, string> = {
  brief: 'Brieven opstellen',
  contract: 'Contracten opstellen',
  aanslag: 'Aanslagen uitlezen',
  velden: 'Velden uit documenten halen',
  antwoord: 'Antwoorden op tickets',
  ticket: 'Tickets inspreken',
  post: 'Post uitlezen (Secretariaat)',
};
const ORDER = Object.keys(LABELS);
const sum = (rows: Row[], f: (r: Row) => boolean = () => true) => rows.filter(f).reduce((a, r) => ({ calls: a.calls + r.calls, tokens: a.tokens + r.tokens }), { calls: 0, tokens: 0 });
const fmt = (n: number) => n.toLocaleString('nl-NL');

/** Voor de eigenaar: wat er deze en vorige maand aan AI is gebruikt, per soort en per medewerker. We meten, we begrenzen niet. */
export default function AiUsageCard() {
  const { ws, isOwner } = useWorkspace();
  const [data, setData] = useState<{ thisMonth: Row[]; lastMonth: Row[]; months: MonthRow[] } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!isOwner || !CLERK_ON) return;
    fetch('/api/usage')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setData)
      .catch(() => setFailed(true));
  }, [isOwner]);

  if (!isOwner || !CLERK_ON) return null;
  if (failed) return null;
  if (!data) return null;

  const total = sum(data.thisMonth);
  const last = sum(data.lastMonth);
  const members = ws.members.filter((m) => data.thisMonth.some((r) => r.memberId === m.id));
  return (
    <section className="tk-card tk-aiusage">
      <h2>{t('AI-gebruik')}</h2>
      <p className="tk-muted">{t('Wat er deze maand aan AI is gebruikt. Alleen jij als eigenaar ziet dit. Alleen brieven en contracten tellen mee voor de limiet van je pakket; de rest meten we alleen.')}</p>
      <div className="tk-aiusage-total">
        <span>
          <strong>{fmt(total.calls)}</strong> {t('aanroepen deze maand')}
        </span>
        <span className="tk-muted">
          {t('Vorige maand')}: {fmt(last.calls)}
        </span>
      </div>
      <table className="tk-table">
        <thead>
          <tr>
            <th>{t('Soort')}</th>
            <th>{t('Deze maand')}</th>
            <th>{t('Vorige maand')}</th>
          </tr>
        </thead>
        <tbody>
          {ORDER.map((k) => (
            <tr key={k}>
              <td>{t(LABELS[k])}</td>
              <td>{fmt(sum(data.thisMonth, (r) => r.kind === k).calls)}</td>
              <td>{fmt(sum(data.lastMonth, (r) => r.kind === k).calls)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {data.months.length > 0 && (
        <>
          <h3>{t('Per maand')}</h3>
          <div className="tk-aiusage-scroll">
            <table className="tk-table">
              <thead>
                <tr>
                  <th>{t('Maand')}</th>
                  <th>{t('AI-aanroepen')}</th>
                  <th>{t('Tokens')}</th>
                  <th>{t('Geschatte AI-kosten')}</th>
                  <th>{t('Nieuwe tickets')}</th>
                  <th>{t('Brieven')}</th>
                </tr>
              </thead>
              <tbody>
                {data.months.map((m) => (
                  <tr key={m.month}>
                    <td>{new Date(`${m.month}-01T12:00:00`).toLocaleDateString(dateLocale(), { month: 'long', year: 'numeric' })}</td>
                    <td>{fmt(m.calls)}</td>
                    <td>{fmt(m.tokens)}</td>
                    <td>{m.euros > 0 && m.euros < 0.01 ? '< € 0,01' : `€ ${m.euros.toLocaleString('nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}</td>
                    <td>{fmt(m.tickets)}</td>
                    <td>{fmt(m.letters)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="tk-note">{t('De kosten zijn een schatting op basis van de prijs van het AI-model en een vaste wisselkoers. Het echte bedrag staat op de factuur van de AI-aanbieder.')}</p>
        </>
      )}
      {members.length > 0 && (
        <>
          <h3>{t('Per medewerker')}</h3>
          <table className="tk-table">
            <tbody>
              {members.map((m) => (
                <tr key={m.id}>
                  <td>{m.name}</td>
                  <td>{fmt(sum(data.thisMonth, (r) => r.memberId === m.id).calls)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}
