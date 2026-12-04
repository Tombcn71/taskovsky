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

const NAV = [
  { href: '/app', label: 'Dashboard', icon: 'M3 10l9-7 9 7v10a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1V10z' },
  { href: '/app/spaces', label: 'Spaces', icon: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z' },
  { href: '/app/klanten', label: 'Klanten', icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM4 21v-1a6 6 0 016-6h4a6 6 0 016 6v1' },
  { href: '/app/projecten', label: 'Projecten', icon: 'M3 21h18M5 21V7l7-4 7 4v14M9 9h1M14 9h1M9 13h1M14 13h1M9 17h1M14 17h1' },
  { href: '/app/taken', label: 'Taken', icon: 'M9 11l3 3 8-8M20 12v7a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h9' },
  { href: '/app/tickets', label: 'Tickets', icon: 'M3 8a2 2 0 012-2h14a2 2 0 012 2v2a2 2 0 000 4v2a2 2 0 01-2 2H5a2 2 0 01-2-2v-2a2 2 0 000-4V8z' },
  { href: '/app/documenten', label: 'Documenten', icon: SPARKLES },
  { href: '/app/offertes', label: 'Offertes', icon: 'M9 12h6M9 16h6M9 8h2M5 3h10l4 4v14H5z' },
  { href: '/app/tijd', label: 'Tijd', icon: 'M12 7v5l3 2M12 21a9 9 0 100-18 9 9 0 000 18z' },
  { href: '/app/team', label: 'Team', icon: 'M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8M22 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8' },
  { href: '/app/abonnement', label: 'Abonnement', icon: 'M3 7a2 2 0 012-2h14a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V7zM3 10h18M7 15h4' },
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
  const openTickets = ws.tickets.filter((t) => spaceProjects.has(t.clientId) && t.status !== 'afgehandeld').length;
  const isActive = (href: string) => (href === '/app' ? pathname === '/app' : pathname.startsWith(href));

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
        <p className="tk-org">{ws.orgName}</p>
        <nav className="tk-nav" onClick={() => setMenuOpen(false)}>
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={`tk-nav-${n.href.split('/')[2] ?? 'home'}${isActive(n.href) ? ' active' : ''}`} title={t(n.label)}>
              <Icon d={n.icon} size={18} />
              <span>{t(n.label)}</span>
              {n.href === '/app/tickets' && openTickets > 0 && <b>{openTickets}</b>}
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
      <main className={isTicket ? 'tk-main wide' : 'tk-main'}>
        <div className="tk-top-row">
          {pathname === '/app' ? <h1 className="tk-greet">{t('Goedemorgen, {name}', { name: me?.name.split(' ')[0] ?? '' })}</h1> : <span />}
          <div className="tk-topbar">
            <TimerPill />
            <AppLangSwitch />
            <ThemeToggle />
            {CLERK_ON && <AuthUserButton />}
          </div>
        </div>
        {!pathname.startsWith('/app/spaces') && !pathname.startsWith('/app/team') && (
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
    </div>
  );
}
