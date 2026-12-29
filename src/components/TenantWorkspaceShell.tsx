import React from 'react';
import {
  ArrowLeftRight,
  Bell,
  ChevronRight,
  CreditCard,
  FileText,
  Grid2X2,
  House,
  LayoutDashboard,
  MessageCircle,
  Wrench,
} from 'lucide-react';
import { Relok8Logo } from './BrandLogo';
import type { SupportedLocale } from '../utils/formatters';
import { navigateTo } from '../utils/router';
import './tenant-workspace.css';

type TenantWorkspaceShellProps = {
  locale: SupportedLocale;
  name?: string;
  stats?: { home: number; tenancy: number; repairs: number };
  children: React.ReactNode;
};

type TenantNavItem = {
  label: string;
  path: string;
  icon: React.ComponentType<any>;
  tab?: string;
};

function greeting(locale: SupportedLocale, name: string) {
  const hour = new Date().getHours();
  const en = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const pl = hour < 12 ? 'Dzień dobry' : hour < 18 ? 'Dzień dobry' : 'Dobry wieczór';
  return locale === 'pl' ? `${pl}, ${name}` : `${en}, ${name}`;
}

export function TenantWorkspaceShell({ locale, name, stats = { home: 0, tenancy: 0, repairs: 0 }, children }: TenantWorkspaceShellProps) {
  const pl = locale === 'pl';
  const prefix = pl ? '/pl' : '';
  const say = (en: string, po: string) => (pl ? po : en);
  const currentPath = typeof window !== 'undefined' && window.location ? (window.location.pathname || '') : '';
  const displayName = name?.trim() || say('there', 'tam');

  const nav: TenantNavItem[] = [
    { label: say('My Place', 'Moje miejsce'), path: `${prefix}/place`, icon: House },
    { label: say('Payments', 'Płatności'), path: `${prefix}/os`, tab: 'ledger', icon: CreditCard },
    { label: say('Requests', 'Zgłoszenia'), path: `${prefix}/os`, tab: 'maintenance', icon: Wrench },
    { label: say('Documents', 'Dokumenty'), path: `${prefix}/os`, tab: 'documents', icon: FileText },
    { label: say('Move & transfer', 'Przeprowadzka i cesja'), path: `${prefix}/list`, icon: ArrowLeftRight },
    { label: say('Services', 'Usługi'), path: `${prefix}/services`, icon: Grid2X2 },
    { label: say('Messages', 'Wiadomości'), path: `${prefix}/messages`, icon: MessageCircle },
  ];

  const go = (item: TenantNavItem) => navigateTo(item.path, item.tab ? { role: 'tenant', tab: item.tab, from: 'place' } : undefined);
  const isActive = (item: TenantNavItem) => item.path.endsWith('/place')
    ? currentPath.endsWith('/place') || currentPath.endsWith('/my-place')
    : item.path.endsWith('/services')
      ? currentPath.endsWith('/services')
      : item.path.endsWith('/messages')
        ? currentPath.endsWith('/messages')
        : item.path.endsWith('/list')
          ? currentPath.endsWith('/list')
          : currentPath.endsWith('/os') && typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('tab') === item.tab;

  return (
    <main className="r8-tenant-shell" data-tenant-workspace>
      <aside className="r8-tenant-sidebar" aria-label={say('Tenant workspace navigation', 'Nawigacja przestrzeni najemcy')}>
        <div className="r8-tenant-sidebar__brand">
          <Relok8Logo height={32} theme="dark" />
          <span>{say('Tenant workspace', 'Przestrzeń najemcy')}</span>
        </div>

        <nav className="r8-tenant-sidebar__nav">
          {nav.map((item) => {
            const Icon = item.icon;
            const active = isActive(item);
            return (
              <button
                key={item.label}
                type="button"
                className={`r8-tenant-nav-item${active ? ' is-active' : ''}`}
                aria-current={active ? 'page' : undefined}
                onClick={() => go(item)}
              >
                <Icon className="r8-tenant-nav-item__icon" aria-hidden="true" />
                <span>{item.label}</span>
                {active && <ChevronRight className="r8-tenant-nav-item__arrow" aria-hidden="true" />}
              </button>
            );
          })}
        </nav>

        <div className="r8-tenant-sidebar__flex">
          <p className="r8-tenant-sidebar__flex-kicker">Relok8 Flex</p>
          <p>{say('Rent coverage, peace of mind.', 'Spokojniejszy najem i ochrona czynszu.')}</p>
          <button type="button" onClick={() => navigateTo(`${prefix}/services`)}>
            {say('Explore services', 'Zobacz usługi')} <ArrowLeftRight aria-hidden="true" />
          </button>
        </div>
        <div className="r8-tenant-sidebar__footer">
          <span>Relok8</span>
          <small>v2.0</small>
        </div>
      </aside>

      <div className="r8-tenant-main">
        <header className="r8-tenant-topbar">
          <div className="r8-tenant-breadcrumbs" aria-label={say('Current location', 'Bieżąca lokalizacja')}>
            <LayoutDashboard aria-hidden="true" />
            <span>{say('Tenant workspace', 'Przestrzeń najemcy')}</span>
            <span aria-hidden="true">/</span>
            <strong>{say('My Place', 'Moje miejsce')}</strong>
          </div>
          <div className="r8-tenant-topbar__actions">
            <button type="button" className="r8-tenant-icon-button" aria-label={say('Open notifications', 'Otwórz powiadomienia')} onClick={() => navigateTo(`${prefix}/notifications`)}>
              <Bell aria-hidden="true" />
              <span className="r8-tenant-notification-dot" aria-hidden="true" />
            </button>
            <button type="button" className="r8-tenant-profile-button" aria-label={say('Open account', 'Otwórz konto')} onClick={() => navigateTo(`${prefix}/account`)}>
              <span>{displayName.slice(0, 1).toUpperCase()}</span>
            </button>
          </div>
        </header>

        <div className="r8-tenant-content">
          <section className="r8-tenant-hero" aria-labelledby="tenant-workspace-title">
            <div className="r8-tenant-hero__image" aria-hidden="true" />
            <div className="r8-tenant-hero__veil" aria-hidden="true" />
            <div className="r8-tenant-hero__content">
              <p className="r8-tenant-eyebrow">Relok8 · {say('Tenant OS', 'Tenant OS')}</p>
              <h1 id="tenant-workspace-title">{greeting(locale, displayName)}</h1>
              <p>{say('Your tenancy overview and next steps, all in one place.', 'Podsumowanie najmu i kolejne kroki w jednym miejscu.')}</p>
            </div>
          </section>

          <section className="r8-tenant-stat-grid" aria-label={say('Tenancy overview', 'Podsumowanie najmu')}>
            <button type="button" className="r8-tenant-stat-card" onClick={() => go(nav[0])}>
              <span className="r8-tenant-stat-card__icon"><House aria-hidden="true" /></span>
              <span><strong>{stats.home}</strong><small>{say('My home', 'Moje mieszkanie')}</small></span>
              <ChevronRight aria-hidden="true" />
            </button>
            <button type="button" className="r8-tenant-stat-card" onClick={() => navigateTo(`${prefix}/os`, { role: 'tenant', from: 'place' })}>
              <span className="r8-tenant-stat-card__icon"><LayoutDashboard aria-hidden="true" /></span>
              <span><strong>{stats.tenancy}</strong><small>{say('Current tenancy', 'Aktualny najem')}</small></span>
              <ChevronRight aria-hidden="true" />
            </button>
            <button type="button" className="r8-tenant-stat-card" onClick={() => go(nav[2])}>
              <span className="r8-tenant-stat-card__icon"><Wrench aria-hidden="true" /></span>
              <span><strong>{stats.repairs}</strong><small>{say('Open requests', 'Otwarte zgłoszenia')}</small></span>
              <ChevronRight aria-hidden="true" />
            </button>
          </section>

          <section className="r8-tenant-workspace-content" aria-label={say('Home details', 'Szczegóły mieszkania')}>
            {children}
          </section>
        </div>
      </div>
    </main>
  );
}
