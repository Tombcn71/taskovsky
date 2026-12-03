'use client';

import { useState } from 'react';
import type { HomeStrings } from '../home-i18n';

/** Pakketten (prijzen excl. btw). Dezelfde bedragen komen straks in de Mollie-abonnementen. */
export const PLANS = [
  { id: 'basis', spaces: 1, docs: 50, month: 29, year: 290 },
  { id: 'pro', spaces: 3, docs: 200, month: 59, year: 590, popular: true },
  { id: 'kantoor', spaces: 10, docs: 1000, month: 119, year: 1190 },
] as const;

export default function Pricing({ p, locale }: { p: HomeStrings['pricing']; locale: string }) {
  const [yearly, setYearly] = useState(false);
  const price = (v: number) => `€ ${v.toLocaleString(locale)}`;

  return (
    <section className="hm-wrap hm-section" id="prijzen">
      <div className="hm-head">
        <h2>{p.title}</h2>
        <p>{p.lead}</p>
      </div>

      <div className="hm-billing" role="group" aria-label={p.title}>
        <button className={!yearly ? 'active' : ''} onClick={() => setYearly(false)}>
          {p.monthly}
        </button>
        <button className={yearly ? 'active' : ''} onClick={() => setYearly(true)}>
          {p.yearly} <span className="hm-save">{p.yearlyNote}</span>
        </button>
      </div>

      <div className="hm-plans">
        {PLANS.map((plan, i) => (
          <div key={plan.id} className={'popular' in plan ? 'hm-plan popular' : 'hm-plan'}>
            {'popular' in plan && <span className="hm-plan-badge">{p.popular}</span>}
            <h3>{p.names[i]}</h3>
            <p className="hm-price">
              <strong>{price(yearly ? plan.year : plan.month)}</strong>
              <span>
                {yearly ? p.perYear : p.perMonth}, {p.vat}
              </span>
            </p>
            <ul>
              <li>{p.spaces(plan.spaces)}</li>
              <li>{p.docs(plan.docs)}</li>
              {p.common.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
            <a className={'popular' in plan ? 'hm-btn' : 'hm-btn outline'} href="/sign-up">
              {p.cta}
            </a>
          </div>
        ))}
      </div>
    </section>
  );
}
