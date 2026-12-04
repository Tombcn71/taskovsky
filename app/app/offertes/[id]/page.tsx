'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useWorkspace } from '../../lib/store';
import type { Quote, QuoteRate } from '../../lib/types';
import { quoteFileName, snapshot } from '../../lib/quotes';
import { token } from '../../lib/tickets';
import { t } from '../../lib/i18n';
import QuoteDocument from '@/app/components/QuoteDocument';
import { useConfirm, useToast } from '../../components/feedback';
import { Done, Empty, PageHead, formatDate } from '../../components/ui';
import '@/app/quote.css';

const MSG: Record<string, string> = {
  nl: 'Beste [naam],\n\nHierbij ontvang je onze offerte "[titel]". Via deze link kun je de offerte en de algemene voorwaarden bekijken en online accepteren:\n[link]\n\nMet vriendelijke groet,',
  pl: 'Dzień dobry [naam],\n\nPrzesyłamy naszą ofertę „[titel]”. Pod tym linkiem możesz zapoznać się z ofertą i ogólnymi warunkami oraz zaakceptować je online:\n[link]\n\nZ poważaniem,',
  en: 'Dear [naam],\n\nPlease find our quotation "[titel]". Using this link you can view the quotation and our terms and conditions and accept them online:\n[link]\n\nKind regards,',
};

export default function OfferteEditor() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { ws, space, update } = useWorkspace();
  const toast = useToast();
  const confirm = useConfirm();
  const q = (ws.quotes ?? []).find((x) => x.id === id);
  if (!q) return <Empty>{t('Offerte niet gevonden.')}</Empty>;
  const customer = ws.customers.find((c) => c.id === q.customerId);
  const locked = q.status !== 'concept';
  const set = (patch: Partial<Quote>) => update((w) => ({ ...w, quotes: (w.quotes ?? []).map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
  const field = (k: keyof Quote) => ({ value: String(q[k] ?? ''), onChange: (e: { target: { value: string } }) => set({ [k]: e.target.value } as Partial<Quote>), disabled: locked });
  const link = q.token && typeof window !== 'undefined' ? `${window.location.origin}/offerte/${q.token}` : '';
  const lang = customer?.language ?? 'pl';
  const message = (MSG[lang] ?? MSG.en).replace('[naam]', customer?.contact || customer?.name || '').replace('[titel]', q.title).replace('[link]', link);

  async function send() {
    if (!space?.terms && !(await confirm({ title: t('Geen algemene voorwaarden'), text: t('Er zijn nog geen algemene voorwaarden geüpload (Spaces → Instellingen). Toch versturen?'), confirmLabel: t('Versturen') })))
      return;
    set({ status: 'verzonden', token: q!.token ?? token(), sentAt: new Date().toISOString(), sent: snapshot(q!, customer, space) });
    toast(t('Offerte klaar om te versturen. Kopieer het bericht met de link.'));
  }

  async function remove() {
    if (!(await confirm({ title: t('Offerte verwijderen'), text: q!.number, danger: true }))) return;
    update((w) => ({ ...w, quotes: (w.quotes ?? []).filter((x) => x.id !== id) }), `Offerte verwijderd: ${q!.number}`);
    router.push('/app/offertes');
  }

  const setRate = (i: number, patch: Partial<QuoteRate>) => set({ rates: q.rates.map((r, j) => (j === i ? { ...r, ...patch } : r)) });

  return (
    <>
      <Link href="/app/offertes" className="tk-back">
        {t('← Offertes')}
      </Link>
      <PageHead
        title={`${q.number} · ${q.title}`}
        sub={customer ? `${customer.name} · ${t('Taal')}: ${lang.toUpperCase()}` : ''}
        action={
          q.status === 'geaccepteerd' ? (
            <Done>{t('Geaccepteerd op {date}', { date: formatDate(q.acceptedAt ?? '') })}</Done>
          ) : q.status === 'verzonden' ? (
            <span className="tk-pill s-bezig">{t('Verzonden')}</span>
          ) : (
            <div className="tk-actions">
              <button className="tk-btn danger" onClick={remove}>
                {t('Verwijderen')}
              </button>
              <button className="tk-btn primary" onClick={send}>
                {t('Versturen')}
              </button>
            </div>
          )
        }
      />

      {q.status !== 'concept' && (
        <section className="tk-card tk-request">
          <label>
            {t('Bericht aan de klant')} ({lang.toUpperCase()})
            <textarea rows={7} readOnly value={message} />
          </label>
          <p className="tk-muted">
            {t('Bijlagen')}: {quoteFileName(q, customer?.name)}
            {space?.terms && ` · ${space.terms.name}`}
          </p>
          <div className="tk-actions">
            <button className="tk-btn" onClick={() => navigator.clipboard.writeText(message).then(() => toast(t('Gekopieerd')))}>
              {t('Bericht kopiëren')}
            </button>
            <a className="tk-btn" href={link} target="_blank" rel="noreferrer">
              {t('Klantweergave openen')}
            </a>
          </div>
          <p className="tk-note">{t('Versturen per e-mail volgt zodra het domein is gekoppeld. Tot die tijd kun je het bericht kopiëren. De meegestuurde versie is bewaard.')}</p>
        </section>
      )}

      <div className="tk-compare">
        {!locked ? (
          <section className="tk-card tk-pane">
            <h2>{t('Offerte')}</h2>
            <div className="tk-fields">
              <label>
                {t('Titel')}
                <input {...field('title')} />
              </label>
              <label>
                {t('Geldig tot')}
                <input type="date" {...field('validUntil')} />
              </label>
              <label>
                {t('Inleiding (optioneel)')}
                <textarea rows={3} {...field('intro')} />
              </label>
              {q.kind === 'abonnement' ? (
                <>
                  <label>
                    {t('Maandprijs')}
                    <input {...field('monthlyPrice')} placeholder="€ 100,00" />
                  </label>
                  <label>
                    {t('Inbegrepen diensten (één per regel)')}
                    <textarea rows={5} value={q.included.join('\n')} onChange={(e) => set({ included: e.target.value.split('\n').filter((x) => x.trim()) })} />
                  </label>
                  <div className="tk-grid-2">
                    <label>
                      {t('Boekingslimiet per jaar')}
                      <input {...field('bookingLimit')} inputMode="numeric" />
                    </label>
                    <label>
                      {t('Adviesuren')}
                      <span className="tk-inline">
                        <input {...field('adviceHours')} inputMode="numeric" />
                        <select value={q.advicePeriod} onChange={(e) => set({ advicePeriod: e.target.value as 'maand' | 'jaar' })}>
                          <option value="jaar">{t('per jaar')}</option>
                          <option value="maand">{t('per maand')}</option>
                        </select>
                      </span>
                    </label>
                  </div>
                  <fieldset className="tk-plan">
                    <legend>{t('Werk buiten het abonnement')}</legend>
                    {q.rates.map((r, i) => (
                      <div key={i} className="tk-rate">
                        <input value={r.service} onChange={(e) => setRate(i, { service: e.target.value })} placeholder={t('Dienst')} />
                        <select value={r.unit} onChange={(e) => setRate(i, { unit: e.target.value as QuoteRate['unit'] })}>
                          <option value="eenheid">{t('per eenheid')}</option>
                          <option value="uur">{t('per uur')}</option>
                          <option value="aanvraag">{t('op aanvraag')}</option>
                        </select>
                        {r.unit !== 'aanvraag' && (
                          <>
                            <input value={r.price} onChange={(e) => setRate(i, { price: e.target.value })} placeholder="€ 17,50" />
                            <input value={r.unitLabel} onChange={(e) => setRate(i, { unitLabel: e.target.value })} placeholder={t('per begonnen groep van 10 boekingen')} />
                          </>
                        )}
                        <button className="tk-btn danger" onClick={() => set({ rates: q.rates.filter((_, j) => j !== i) })} aria-label={t('Verwijderen')}>
                          ×
                        </button>
                      </div>
                    ))}
                    <button className="tk-btn" onClick={() => set({ rates: [...q.rates, { service: '', unit: 'uur', price: '', unitLabel: '' }] })}>
                      {t('+ Tarief')}
                    </button>
                  </fieldset>
                </>
              ) : (
                <>
                  <label>
                    {t('Omvang van de opdracht')}
                    <textarea rows={5} {...field('scope')} />
                  </label>
                  <div className="tk-grid-2">
                    <label>
                      {t('Prijs')}
                      <input {...field('price')} placeholder="€ 450,00" />
                    </label>
                    <label>
                      {t('Uitvoeringsdatum (optioneel)')}
                      <input type="date" {...field('executionDate')} />
                    </label>
                  </div>
                </>
              )}
              <p className="tk-note">
                {t('Bestandsnaam van de bijlage')}: {quoteFileName(q, customer?.name)}
              </p>
            </div>
          </section>
        ) : null}
        <section className={locked ? 'tk-quote-preview wide' : 'tk-quote-preview'}>
          <QuoteDocument
            q={q.sent ?? q}
            org={q.sent?.org ?? (space ? { name: space.name, address: space.address, postcode: space.postcode, city: space.city, kvk: space.kvk, email: space.email, phone: space.phone, logo: space.logo } : undefined)}
            customer={q.sent?.customerSnapshot ?? customer}
            signature={q.signature}
            termsName={q.sent?.termsName ?? space?.terms?.name}
          />
        </section>
      </div>
    </>
  );
}
