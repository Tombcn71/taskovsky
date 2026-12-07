'use client';

import { useEffect, useState } from 'react';
import type { Lang } from './i18n';
import { home } from './home-i18n';
import { Icon, SPARKLES, Wordmark } from './components/icons';
import { HOME_ICONS } from './components/home-icons';
import LangSwitch from './components/LangSwitch';
import SignupForm from './components/SignupForm';
import HomeMock from './components/HomeMock';
import HowItWorks from './components/HowItWorks';
import HomeNav from './components/HomeNav';
import Pricing from './components/Pricing';
import HomeAuth from './components/HomeAuth';
import { CLERK_ON } from '@/lib/clerk-config';
import './home.css';

const FLOW_CLASS = ['spaces', 'projects', 'tasks', 'tickets'];

export default function Page() {
  const [lang, setLang] = useState<Lang>('pl');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('lang');
      if (saved === 'pl' || saved === 'nl' || saved === 'en') setLang(saved);
    } catch {}
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem('lang', lang);
    } catch {}
  }, [lang]);

  const s = home[lang];

  return (
    <div className="hm">
      <header className="hm-wrap hm-header">
        <Wordmark size="md" />
        <HomeNav lang={lang} />
        <div className="hm-actions">
          {CLERK_ON ? (
            <HomeAuth s={s} />
          ) : (
            <a className="hm-btn" href="/app">
              {s.dashboard}
            </a>
          )}
          <LangSwitch lang={lang} onChange={setLang} />
        </div>
      </header>

      <main>
        <section className="hm-wrap hm-hero">
          <div className="hm-hero-text">
            <span className="hm-badge">
              <span className="hm-badge-dot" />
              {s.badge}
            </span>
            <h1>
              {s.titleA}
              <br />
              {s.titleB}
              <span className="hm-dot" aria-hidden="true" />
            </h1>
            <p className="hm-lead">{s.lead}</p>
            <SignupForm s={s} lang={lang} />
          </div>
          <HomeMock m={s.mock} />
        </section>

        <section className="hm-wrap hm-section" id="functies">
          <div className="hm-head">
            <h2>{s.flowTitle}</h2>
            <p>{s.flowLead}</p>
          </div>
          <div className="hm-flow">
            {s.flow.map((f, i) => (
              <div key={f.name} className={`hm-flow-card hm-fn-${FLOW_CLASS[i]}`}>
                <span className="hm-flow-ico">
                  <Icon d={HOME_ICONS.flow[i]} size={24} />
                </span>
                <h3>{f.name}</h3>
                <p>{f.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="hm-wrap hm-section" id="ai">
          <div className="hm-ai">
            <div className="hm-head left">
              <span className="hm-sparkle" aria-hidden="true">
                <Icon d={SPARKLES} size={36} />
              </span>
              <h2>{s.aiTitle}</h2>
              <p>{s.aiLead}</p>
            </div>
            <ol className="hm-steps">
              {s.steps.map((st, i) => (
                <li key={st.name}>
                  <span className="hm-step-ico">
                    <Icon d={HOME_ICONS.steps[i]} size={20} />
                  </span>
                  <div>
                    <h3>{st.name}</h3>
                    <p>{st.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="hm-note">
              <span className="hm-check" aria-hidden="true" />
              {s.aiNote}
            </p>
          </div>
        </section>

        <section className="hm-wrap hm-section">
          <div className="hm-promise">
            <div className="hm-promise-text">
              <h2>{s.promiseTitle}</h2>
              <p>{s.promiseLead}</p>
            </div>
            <div className="hm-grid" aria-hidden="true">
              {Array.from({ length: 12 }, (_, i) => (
                <span key={i} />
              ))}
            </div>
          </div>
        </section>

        <HowItWorks lang={lang} />

        <Pricing p={s.pricing} locale={lang === 'pl' ? 'pl-PL' : lang === 'en' ? 'en-GB' : 'nl-NL'} />

        <section className="hm-wrap hm-closing">
          <h2>
            {s.closing}
            <span className="hm-dot" aria-hidden="true" />
          </h2>
          <p>{s.closingLead}</p>
          <SignupForm s={s} lang={lang} />
        </section>
      </main>

      <footer className="hm-wrap hm-footer">
        <Wordmark size="sm" />
        <p>
          © {new Date().getFullYear()} taskovsky. {s.footer}
        </p>
      </footer>
    </div>
  );
}
