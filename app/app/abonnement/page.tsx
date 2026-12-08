'use client';

import { useEffect, useState } from 'react';
import { PLANS, VAT, type Interval, type PlanId } from '@/lib/plans';
import { useWorkspace } from '../lib/store';
import { dateLocale, t } from '../lib/i18n';
import { useBilling } from '../components/billing';
import { useConfirm, useToast } from '../components/feedback';
import { Dots, PageHead } from '../components/ui';
import AiUsageCard from '../components/AiUsageCard';

const fmtDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'long', year: 'numeric' }) : '—');
const eur = (n: number) => `€ ${n.toLocaleString(dateLocale())}`;

export default function Abonnement() {
  const { ws } = useWorkspace();
  const { billing, refresh } = useBilling();
  const toast = useToast();
  const confirm = useConfirm();
  const [interval, setInterval] = useState<Interval>('month');
  const [busy, setBusy] = useState<PlanId | 'cancel' | ''>('');

  // terug van de betaalpagina van Mollie
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has('terug')) return;
    window.history.replaceState(null, '', '/app/abonnement');
    refresh('payment').then((b) => {
      if (b?.status === 'active') toast(t('Betaling gelukt. Je abonnement is actief.'));
      else toast(t('De betaling is niet afgerond. Probeer het opnieuw.'), 'error');
    });
  }, [refresh, toast]);

  useEffect(() => {
    if (billing?.interval) setInterval(billing.interval);
  }, [billing?.interval]);

  if (!billing) return <PageHead title={t('Abonnement')} />;

  const current = billing.status === 'active' || billing.status === 'past_due' ? billing.plan : null;
  // in de proefperiode: het pakket dat op de homepage is gekozen
  const trialPlan = billing.status === 'trial' ? billing.plan : null;
  const inTrial = billing.status === 'trial';

  async function choose(plan: PlanId) {
    setBusy(plan);
    try {
      const res = await fetch('/api/billing/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ plan, interval }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      if (json.url) return void (window.location.href = json.url); // naar Mollie
      await refresh();
      toast(t('Je pakket is gewijzigd.'));
    } catch (e) {
      toast(e instanceof Error ? e.message : t('Er ging iets mis.'), 'error');
    } finally {
      setBusy('');
    }
  }

  async function cancel() {
    if (!(await confirm({ title: t('Abonnement opzeggen'), text: t('Je kunt taskovsky blijven gebruiken tot het einde van de betaalde periode.'), confirmLabel: t('Opzeggen'), danger: true }))) return;
    setBusy('cancel');
    try {
      const res = await fetch('/api/billing/cancel', { method: 'POST' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      await refresh();
      toast(t('Je abonnement is opgezegd.'));
    } catch (e) {
      toast(e instanceof Error ? e.message : t('Er ging iets mis.'), 'error');
    } finally {
      setBusy('');
    }
  }

  const statusText = {
    trial: t('Je proefperiode loopt tot {date}.', { date: fmtDate(billing.trialEndsAt) }),
    active: t('Pakket {plan}, {interval}. Volgende betaling rond {date}.', {
      plan: PLANS.find((p) => p.id === billing.plan)?.name ?? '',
      interval: t(billing.interval === 'year' ? 'per jaar' : 'per maand'),
      date: fmtDate(billing.currentPeriodEnd),
    }),
    canceled: t('Opgezegd. Je kunt taskovsky gebruiken tot {date}.', { date: fmtDate(billing.currentPeriodEnd) }),
    past_due: t('De laatste betaling is mislukt. Mollie probeert het opnieuw; controleer je betaalgegevens.'),
    expired: t('Je proefperiode is afgelopen. Kies een pakket om verder te gaan.'),
    free: t('Gratis toegang als eigenaar van taskovsky. Geen betaling, geen einddatum, geen limieten.'),
  }[billing.status];

  return (
    <>
      <PageHead title={t('Abonnement')} sub={ws.orgName} />
      <AiUsageCard />

      <section className={`tk-card tk-billing-status s-${billing.status}`}>
        <p className="tk-billing-text">{statusText}</p>
        <div className="tk-usage">
          <span>
            {t('AI-documenten deze maand')}: <strong>{billing.docsUsed}</strong>{billing.status !== 'free' && ` / ${billing.docsLimit}`}
          </span>
          <span>
            {t('Spaces')}: <strong>{ws.spaces.length}</strong>{billing.status !== 'free' && ` / ${billing.spacesLimit}`}
          </span>
        </div>
        {billing.status === 'active' && billing.isOwner && (
          <button className="tk-link tk-cancel" onClick={cancel} disabled={Boolean(busy)}>
            {t('Abonnement opzeggen')}
          </button>
        )}
      </section>

      {billing.status === 'free' ? null : !billing.isOwner ? (
        <p className="tk-muted">{t('Alleen de eigenaar kan het abonnement wijzigen.')}</p>
      ) : (
        <>
          <div className="tk-switch tk-billing-switch">
            <button className={interval === 'month' ? 'active' : ''} onClick={() => setInterval('month')}>
              {t('Per maand')}
            </button>
            <button className={interval === 'year' ? 'active' : ''} onClick={() => setInterval('year')}>
              {t('Per jaar')} · {t('2 maanden gratis')}
            </button>
          </div>

          <div className="tk-plans">
            {PLANS.map((p) => {
              const isCurrent = current === p.id && billing.interval === interval;
              return (
                <article key={p.id} className={isCurrent || (trialPlan === p.id && billing.interval === interval) ? 'tk-card tk-plan current' : 'tk-card tk-plan'}>
                  {trialPlan === p.id && billing.interval === interval && <span className="tk-plan-tag">{t('Je proefperiode')}</span>}
                  <h3>{t(p.name)}</h3>
                  <p className="tk-plan-price">
                    <strong>{eur(interval === 'year' ? p.year : p.month)}</strong>
                    <small>
                      {t(interval === 'year' ? 'per jaar' : 'per maand')}, {t('excl. btw')}
                    </small>
                  </p>
                  <ul>
                    <li>{t(p.spaces === 1 ? '1 space' : '{n} spaces', { n: p.spaces })}</li>
                    <li>{t('{n} AI-documenten per maand', { n: p.docs })}</li>
                  </ul>
                  <button className={isCurrent ? 'tk-btn' : 'tk-btn primary'} disabled={isCurrent || Boolean(busy)} onClick={() => choose(p.id)}>
                    {busy === p.id && <Dots />}
                    {t(isCurrent ? 'Huidig pakket' : current ? 'Overstappen' : 'Kiezen')}
                  </button>
                </article>
              );
            })}
          </div>

          <p className="tk-note">
            {t('Prijzen zijn exclusief {vat}% btw. Je betaalt veilig via Mollie (iDEAL, creditcard of automatische incasso).', { vat: Math.round(VAT * 100) })}{' '}
            {inTrial && t('In je proefperiode betaal je nu € 0,01 om de automatische incasso te machtigen; de eerste echte betaling volgt na je proefperiode.')}
          </p>
        </>
      )}
    </>
  );
}
