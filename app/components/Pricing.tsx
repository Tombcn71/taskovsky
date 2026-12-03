'use client';

import { useState } from 'react';
import type { HomeStrings } from '../home-i18n';

import { PLANS } from '@/lib/plans';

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
            <a
              className={'popular' in plan ? 'hm-btn' : 'hm-btn outline'}
              href="/sign-up"
              onClick={() => {
                // gekozen pakket bewaren: de proefperiode start straks met dit pakket
                try {
                  localStorage.setItem('tk-plan', JSON.stringify({ plan: plan.id, interval: yearly ? 'year' : 'month' }));
                } catch {}
              }}
            >
              {p.cta}
            </a>
          </div>
        ))}
      </div>
    </section>
  );
}
