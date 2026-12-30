import { useEffect, useRef, type ReactNode } from 'react';
import { ArrowLeftRight, ArrowUpRight, Bell, CalendarDays, ChevronRight, CreditCard,
  FileText, Grid2X2, House, Menu, MessageCircle, UserRound, Wrench, X } from 'lucide-react';
import { Relok8Logo } from './BrandLogo';
import { api } from '../../convex/_generated/api';
import { useQuery } from 'convex/react';
import type { SupportedLocale } from '../utils/formatters';
import { navigateTo } from '../utils/router';
import './tenant-workspace.css';

export type LinkedDestination = 'messages' | 'account' | 'notifications' | 'transfer' | 'services';
export type TenantSection = 'overview' | 'maintenance' | 'documents' | 'ledger' | LinkedDestination;

export function openSection(locale: SupportedLocale, section: TenantSection, params: Record<string, string> = {}) {
  const prefix = locale === 'pl' ? '/pl' : '';
  if (section === 'messages' || section === 'account' || section === 'notifications') {
    navigateTo(prefix + '/' + section, { ...params, workspace: 'tenant', from: 'place' });
  } else {
    navigateTo(prefix + '/place', section === 'overview' ? params : { ...params, tab: section });
  }
}

function greeting(locale: SupportedLocale, name?: string) {
  const hour = new Date().getHours();
  const en = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const pl = hour < 18 ? 'Dzień dobry' : 'Dobry wieczór';
  return (locale === 'pl' ? pl : en) + (name ? ', ' + name : '');
}

type Props = {
  locale: SupportedLocale;
  section: TenantSection;
  name?: string;
  avatar?: string;
  showOverview: boolean;
  current: boolean;
  repairs?: number;
  children: ReactNode;
};

export function TenantWorkspaceShell({ locale, section, name, avatar, current, repairs, showOverview, children }: Props) {
  const say = (en: string, po: string) => locale === 'pl' ? po : en;
  const dialog = useRef<HTMLDialogElement>(null);
  const unread = useQuery(api.domain.read, { operation: 'notifications', input: { workspaceRole: 'tenant' } }) as { readAt?: number }[] | undefined;
  const count = unread?.filter(n => !n.readAt).length || 0;
  const nav = [
    { id: 'overview', label: say('My Place', 'Moje miejsce'), icon: House },
    { id: 'ledger', label: say('Payments', 'Płatności'), icon: CreditCard },
    { id: 'maintenance', label: say('Requests', 'Zgłoszenia'), icon: Wrench },
    { id: 'documents', label: say('Documents', 'Dokumenty'), icon: FileText },
    { id: 'transfer', label: say('Move & transfer', 'Przeprowadzka i cesja'), icon: ArrowLeftRight },
    { id: 'services', label: say('Services', 'Usługi'), icon: Grid2X2 },
    { id: 'messages', label: say('Messages', 'Wiadomości'), icon: MessageCircle },
  ] as const;
  const go = (to: TenantSection) => {
    dialog.current?.close();
    openSection(locale, to);
  };
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 961px)');
    const close = () => { if (desktop.matches) dialog.current?.close(); };
    desktop.addEventListener('change', close);
    return () => desktop.removeEventListener('change', close);
  }, []);
  const sidebar = <>
    <div className="r8-tenant-sidebar__brand"><Relok8Logo height={30} theme="light" /></div>
    <nav className="r8-tenant-sidebar__nav" aria-label={say('Tenant workspace', 'Przestrzeń najemcy')}>
      {nav.map(({ id, label, icon: Icon }) => (
        <button key={id} type="button" className={'r8-tenant-nav-item' + (section === id ? ' is-active' : '')}
          aria-current={section === id ? 'page' : undefined} onClick={() => go(id)}>
          <Icon className="r8-tenant-nav-item__icon" aria-hidden="true" />
          <span>{label}</span>
          {id === 'maintenance' && !!repairs ? <span className="tp-count">{repairs}</span> :
            section === id && <ChevronRight className="r8-tenant-nav-item__arrow" aria-hidden="true" />}
        </button>
      ))}
    </nav>
    <div className="tp-side-end">
      <button type="button" onClick={() => navigateTo(locale === 'pl' ? '/pl' : '/')}>
        {say('Explore homes', 'Przeglądaj lokale')} <ArrowUpRight size={17} aria-hidden="true" />
      </button>
    </div>
  </>;
  const jump = (id: string) => {
    const target = document.getElementById(id);
    target?.focus({ preventScroll: true });
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target?.scrollIntoView({ block: 'center', behavior: reducedMotion ? 'instant' : 'smooth' });
    if (target && !reducedMotion && typeof target.animate === 'function') {
      target.animate([
        { boxShadow: '0 0 0 0 rgba(87, 51, 230, 0)' },
        { boxShadow: '0 0 0 6px rgba(87, 51, 230, .17)', offset: .3 },
        { boxShadow: '0 0 0 0 rgba(87, 51, 230, 0)' },
      ], { duration: 720, easing: 'ease-out' });
    }
  };
  const stats = [
    { icon: House, value: 1, label: say('My home', 'Mój lokal'), action: () => jump('tenant-home') },
    { icon: CalendarDays, value: Number(current), label: say('Current tenancy', 'Aktualny najem'), action: () => jump('tenant-term') },
    { icon: Wrench, value: repairs ?? '—', label: say('Open requests', 'Otwarte zgłoszenia'), action: () => go('maintenance') },
  ];
  return (
    <div className="r8-tenant-shell" data-tenant-workspace={section}>
      <dialog className="tp-menu" aria-label={say('Navigation', 'Nawigacja')} ref={dialog} onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
        <div className="r8-tenant-sidebar">
          <button type="button" className="tp-close" aria-label={say('Close menu', 'Zamknij menu')} onClick={() => dialog.current?.close()}><X /></button>
          {sidebar}
        </div>
      </dialog>
      <div className="r8-tenant-main">
        <header className="r8-tenant-topbar">
          <div className="r8-tenant-topbar__inner">
            <div className="r8-tenant-topbar__brand">
              <button type="button" aria-label={say('Explore Relok8 homes', 'Przeglądaj lokale Relok8')} onClick={() => navigateTo(locale === 'pl' ? '/pl' : '/')}>
                <Relok8Logo height={30} theme="light" />
              </button>
            </div>
            <nav className="r8-tenant-desktop-nav" aria-label={say('Tenant workspace', 'Przestrzeń najemcy')}>
              <button type="button" onClick={() => navigateTo(locale === 'pl' ? '/pl' : '/')}>{say('Explore', 'Odkrywaj')}</button>
              <button type="button" aria-current={section !== 'services' ? 'page' : undefined}
                className={section !== 'services' ? 'is-active' : ''} onClick={() => go('overview')}>{say('My Place', 'Moje miejsce')}</button>
              <button type="button" aria-current={section === 'services' ? 'page' : undefined}
                className={section === 'services' ? 'is-active' : ''} onClick={() => go('services')}>{say('Services', 'Usługi')}</button>
            </nav>
            <div className="r8-tenant-topbar__actions">
              <button type="button" className="r8-tenant-icon-button r8-tenant-messages-button" aria-label={say('Open messages', 'Otwórz wiadomości')} onClick={() => go('messages')}>
                <MessageCircle aria-hidden="true" />
              </button>
              <button type="button" className="r8-tenant-icon-button" aria-label={say('Open notifications', 'Otwórz powiadomienia') + (count ? say(', unread ', ', nieprzeczytane ') + count : '')} onClick={() => go('notifications')}>
                <Bell aria-hidden="true" />{!!count && <span className="r8-tenant-notification-dot" aria-hidden="true" />}
              </button>
              <button type="button" className="r8-tenant-profile-button" aria-label={say('Open account', 'Otwórz konto')} onClick={() => go('account')}>
                {avatar ? <img src={avatar} alt="" /> : name ? name[0].toUpperCase() : <UserRound size={18}/>}
              </button>
              <button type="button" aria-haspopup="dialog" className="tp-open" aria-label={say('Open menu', 'Otwórz menu')} onClick={() => dialog.current?.showModal()}><Menu aria-hidden="true"/></button>
            </div>
          </div>
        </header>
        <div className="r8-tenant-content">
          {showOverview && section === 'overview' && <>
            <section className="r8-tenant-hero" aria-labelledby="tenant-workspace-title">
              <div className="r8-tenant-hero__image" aria-hidden="true" />
              <div className="r8-tenant-hero__veil" aria-hidden="true" />
              <div className="r8-tenant-hero__content">
                <p className="r8-tenant-eyebrow">{say('My Place', 'Moje miejsce')}</p>
                <h1 id="tenant-workspace-title">{greeting(locale, name)}</h1>
                <p>{say('Your home and tenancy at a glance.', 'Twój lokal i najem w skrócie.')}</p>
              </div>
            </section>
            <section className="r8-tenant-stat-grid" aria-label={say('Tenancy overview', 'Podsumowanie najmu')}>
              {stats.map(({ icon: Icon, label, value, action }) => (
                <button key={label} type="button" className="r8-tenant-stat-card" onClick={action}>
                  <span className="r8-tenant-stat-card__icon"><Icon aria-hidden="true" /></span>
                  <span><strong>{value}</strong><small>{label}</small></span><ChevronRight aria-hidden="true" />
                </button>
              ))}
            </section>
          </>}
          {children}
        </div>
      </div>
    </div>
  );
}
