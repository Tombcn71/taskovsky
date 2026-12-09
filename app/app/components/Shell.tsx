'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { Icon, Logo, SPARKLES } from '@/app/components/icons';
import { useStore } from '../lib/store';
import Login from './Login';
import { CLERK_ON } from '@/lib/clerk-config';
import { AuthLogout, AuthUserButton } from './AuthBridge';
import ThemeToggle, { useApplyStoredTheme } from './ThemeToggle';
import { t } from '../lib/i18n';
import AppLangSwitch from './AppLangSwitch';
import SpaceTabs from './SpaceTabs';
import { useBilling } from './billing';
import TimerPill from './TimerPill';
import GlobalSearch from './GlobalSearch';

/** Menu: werk (klanten met projecten, tickets en taken eronder), papier, en onderaan het kantoor. */
const NAV: { href: string; label: string; icon: string; sub?: boolean; bottom?: boolean; also?: string[] }[] = [
  { href: '/app', label: 'Dashboard', icon: 'M3 10l9-7 9 7v10a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1V10z' },
  { href: '/app/klanten', label: 'Klanten', icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM4 21v-1a6 6 0 016-6h4a6 6 0 016 6v1' },
  { href: '/app/projecten', label: 'Projecten', icon: 'M3 21h18M5 21V7l7-4 7 4v14M9 9h1M14 9h1M9 13h1M14 13h1M9 17h1M14 17h1', sub: true },
  { href: '/app/tickets', label: 'Tickets', icon: 'M3 8a2 2 0 012-2h14a2 2 0 012 2v2a2 2 0 000 4v2a2 2 0 01-2 2H5a2 2 0 01-2-2v-2a2 2 0 000-4V8z', sub: true },
  { href: '/app/taken', label: 'Taken', icon: 'M9 11l3 3 8-8M20 12v7a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h9', sub: true },
  { href: '/app/secretariaat', label: 'Secretariaat', icon: 'M3 6h18v12H3zM3 7l9 6 9-6' },
  { href: '/app/documenten', label: 'Documenten', icon: SPARKLES, also: ['/app/sjabloon'] },
  { href: '/app/offertes', label: 'Offertes', icon: 'M9 12h6M9 16h6M9 8h2M5 3h10l4 4v14H5z' },
  { href: '/app/tijd', label: 'Tijd', icon: 'M12 7v5l3 2M12 21a9 9 0 100-18 9 9 0 000 18z', bottom: true },
  { href: '/app/team', label: 'Team', icon: 'M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8M22 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8', bottom: true },
  { href: '/app/instellingen', label: 'Instellingen', icon: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z', bottom: true, also: ['/app/spaces', '/app/abonnement'] },
];

export default function Shell({ children }: { children: ReactNode }) {
  const { ws, ready, logout } = useStore();
  const { billing } = useBilling();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  // Ingeklapt menu (alleen iconen). Op een ticket standaard ingeklapt voor meer ruimte.
  const isTicket = /^\/app\/(documenten|sjabloon)\/[^/]+$/.test(pathname); // editors: twee kolommen
  const [pref, setPref] = useState(false);
  const [ticketCollapsed, setTicketCollapsed] = useState(true);
  useApplyStoredTheme();
  useEffect(() => {
    try {
      setPref(localStorage.getItem('tk-side') === 'collapsed');
    } catch {}
  }, []);
  const collapsed = isTicket ? ticketCollapsed : pref;
  function toggleSide() {
    if (isTicket) return setTicketCollapsed(!collapsed);
    setPref(!collapsed);
    try {
      localStorage.setItem('tk-side', collapsed ? 'open' : 'collapsed');
    } catch {}
  }

  if (!ready) return null;
  if (!ws || !ws.currentUserId) return CLERK_ON ? null : <Login />;

  const me = ws.members.find((m) => m.id === ws.currentUserId);
  const spaceProjects = new Set(ws.clients.filter((c) => c.spaceId === ws.currentSpaceId).map((c) => c.id));
  const isActive = (n: (typeof NAV)[number]) => (n.href === '/app' ? pathname === '/app' : [n.href, ...(n.also ?? [])].some((h) => pathname.startsWith(h)));
  const spaceName = ws.spaces.find((x) => x.id === ws.currentSpaceId)?.name ?? ws.spaces[0]?.name ?? ws.orgName;
  const newTickets = ws.tickets.filter((x) => !x.seenAt && x.status !== 'afgehandeld' && (!x.customerId || ws.customers?.some((c) => c.id === x.customerId && c.spaceId === ws.currentSpaceId) || spaceProjects.has(x.clientId))).length;

  return (
    <div className={collapsed ? 'tk-app collapsed' : 'tk-app'}>
      <aside className={menuOpen ? 'tk-side open' : 'tk-side'}>
        <div className="tk-side-head">
          <Link href="/app" className="tk-brand">
            <Logo size={30} />
            <span className="tk-brand-name wordmark-text">
              taskovsky<span className="wordmark-dot" />
            </span>
          </Link>
          <button className="tk-menu-btn" onClick={() => setMenuOpen(!menuOpen)} aria-label="Menu">
            <Icon d="M4 6h16M4 12h16M4 18h16" size={22} />
          </button>
        </div>
        <p className="tk-org">{spaceName}</p>
        <nav className="tk-nav" onClick={() => setMenuOpen(false)}>
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`tk-nav-${n.href.split('/')[2] ?? 'home'}${isActive(n) ? ' active' : ''}${n.sub ? ' sub' : ''}${n.bottom && !NAV[NAV.indexOf(n) - 1]?.bottom ? ' first-bottom' : ''}`}
              title={t(n.label)}
            >
              <Icon d={n.icon} size={18} />
              <span>{t(n.label)}</span>
              {n.href === '/app/tickets' && newTickets > 0 && <b title={t('Nieuw')}>{newTickets}</b>}
            </Link>
          ))}
        </nav>
        <button className="tk-collapse" onClick={toggleSide} title={t(collapsed ? 'Menu uitklappen' : 'Menu inklappen')} aria-label={t(collapsed ? 'Menu uitklappen' : 'Menu inklappen')}>
          <Icon d={collapsed ? 'M9 6l6 6-6 6' : 'M15 6l-6 6 6 6'} size={18} />
          <span>{t('Inklappen')}</span>
        </button>
        <div className="tk-me">
          <span className="tk-avatar">{me?.name.slice(0, 1).toUpperCase()}</span>
          <div>
            <strong>{me?.name}</strong>
            <small>{t(me?.role ?? '')}</small>
          </div>
          {CLERK_ON ? (
            <AuthLogout onBefore={logout} />
          ) : (
            <button className="tk-link" onClick={logout}>
              {t('Uitloggen')}
            </button>
          )}
        </div>

      </aside>
      <main className={isTicket || /^\/app\/secretariaat\/[^/]+$/.test(pathname) ? 'tk-main wide' : 'tk-main'}>
        <div className="tk-top-row">
          <GlobalSearch />
          <div className="tk-topbar">
            <TimerPill />
            <AppLangSwitch />
            <ThemeToggle />
            {CLERK_ON && <AuthUserButton />}
          </div>
        </div>
        {ws.spaces.length > 1 && !pathname.startsWith('/app/spaces') && !pathname.startsWith('/app/team') && !pathname.startsWith('/app/instellingen') && (
          <div className="tk-header">
            <SpaceTabs overview={pathname === '/app'} />
          </div>
        )}
        {billing && !billing.active && pathname !== '/app/abonnement' && (
          <Link href="/app/abonnement" className="tk-billing-banner">
            {t('Je proefperiode of abonnement is afgelopen. Kies een pakket om taskovsky te blijven gebruiken.')} →
          </Link>
        )}
        {billing?.status === 'past_due' && pathname !== '/app/abonnement' && (
          <Link href="/app/abonnement" className="tk-billing-banner warn">
            {t('De laatste betaling is mislukt. Controleer je betaalgegevens.')} →
          </Link>
        )}
        {children}
      </main>

      {/* telefoon: balk onderaan zoals bij een app; Meer opent het menu */}
      <nav className="tk-tabbar" aria-label={t('Menu')}>
        {[
          { href: '/app', label: 'Dashboard', icon: 'M3 10l9-7 9 7v10a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1V10z', on: pathname === '/app' },
          { href: '/app/tickets', label: 'Tickets', icon: 'M3 8a2 2 0 012-2h14a2 2 0 012 2v2a2 2 0 000 4v2a2 2 0 01-2 2H5a2 2 0 01-2-2v-2a2 2 0 000-4V8z', on: pathname.startsWith('/app/tickets') },
          { href: '/app/secretariaat', label: 'Secretariaat', icon: 'M3 6h18v12H3zM3 7l9 6 9-6', on: pathname.startsWith('/app/secretariaat') },
        ].map((x) => (
          <Link key={x.href} href={x.href} className={x.on && !menuOpen ? 'active' : ''} onClick={() => setMenuOpen(false)}>
            <Icon d={x.icon} size={22} />
            <span>{t(x.label)}</span>
          </Link>
        ))}
        <button type="button" className={menuOpen ? 'active' : ''} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <circle cx="5" cy="12" r="2" />
            <circle cx="12" cy="12" r="2" />
            <circle cx="19" cy="12" r="2" />
          </svg>
          <span>{t('Meer')}</span>
        </button>
      </nav>
    </div>
  );
}
