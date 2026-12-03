import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { StoreProvider } from './lib/store';
import Shell from './components/Shell';
import { LangProvider } from './lib/i18n';
import { CLERK_ON } from '@/lib/clerk-config';
import { AuthBridge } from './components/AuthBridge';
import { FeedbackProvider } from './components/feedback';
import { BillingProvider } from './components/billing';
import './app.css';

export const metadata: Metadata = {
  title: 'Taskovsky – prototype',
  robots: { index: false },
};

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    // volgorde: meldingen > opslag > taal (taal tekent bij wisselen opnieuw, de opslag niet)
    <FeedbackProvider>
      <StoreProvider>
        <BillingProvider>
          <LangProvider>
            {CLERK_ON && <AuthBridge />}
            <Shell>{children}</Shell>
          </LangProvider>
        </BillingProvider>
      </StoreProvider>
    </FeedbackProvider>
  );
}
