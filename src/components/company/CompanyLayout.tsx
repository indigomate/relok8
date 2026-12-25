import React, { useEffect, useId, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Globe,
  Menu,
  X,
} from 'lucide-react';
import { companyPath, CompanySubpath } from '../../utils/domains';
import { navigateTo, RouteType } from '../../utils/router';
import { COMPANY_SEO, PLATFORM_MODULES, ReadinessStatus } from '../../data/companyContent';
import { ReadinessBadge } from './CompanyVisuals';
import { corporateAppHref, followCorporateLink } from './CompanyPageSystem';
import './company-site.css';

interface CompanyLayoutProps {
  activeRoute: RouteType;
  locale: 'en' | 'pl';
  onSelectLocale: (next: 'en' | 'pl') => void;
  children: React.ReactNode;
}

export const CompanyLayout: React.FC<CompanyLayoutProps> = ({
  activeRoute,
  locale,
  onSelectLocale,
  children,
}) => {
  const pl = locale === 'pl';
  const [platformOpen, setPlatformOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const platformMenuRef = useRef<HTMLDivElement>(null);
  const platformTriggerRef = useRef<HTMLButtonElement>(null);
  const mobileTriggerRef = useRef<HTMLButtonElement>(null);
  const platformMenuId = useId();
  const mobileDrawerId = useId();

  useEffect(() => {
    setPlatformOpen(false);
    setMobileMenuOpen(false);
  }, [activeRoute, locale]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (platformOpen) {
        setPlatformOpen(false);
        platformTriggerRef.current?.focus();
      }
      if (mobileMenuOpen) {
        setMobileMenuOpen(false);
        mobileTriggerRef.current?.focus();
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      if (platformMenuRef.current && !platformMenuRef.current.contains(e.target as Node)) {
        setPlatformOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, [platformOpen, mobileMenuOpen]);

  const closeMenus = () => { setPlatformOpen(false); setMobileMenuOpen(false); };
  const followCompany = (event: React.MouseEvent<HTMLAnchorElement>, path: CompanySubpath) =>
    followCorporateLink(event, companyPath(path, locale), closeMenus);
  const marketplaceHome = corporateAppHref('online', locale);
  const osPath = corporateAppHref('io', locale, '/os');
  const privacyPath = companyPath('/legal/privacy', locale);
  const termsPath = companyPath('/legal/terms', locale);
  const cookiesPath = companyPath('/legal/cookies', locale);
  const marketplacePrivacyPath = corporateAppHref('online', locale, '/legal/privacy');
  const marketplaceTermsPath = corporateAppHref('online', locale, '/legal/terms');

  const isPlatformRoute = activeRoute.startsWith('company-') && activeRoute.includes('platform') || ['developers', 'company-technology'].includes(activeRoute) ||
    ['company-property-dna', 'company-tenant-os', 'company-landlord-os', 'company-onlo', 'company-payments'].includes(activeRoute);

  const navLinkClass = (isActive: boolean) =>
    `min-h-11 px-3 py-2 rounded-xl text-sm font-medium whitespace-nowrap inline-flex items-center gap-1 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
      isActive
        ? 'bg-indigo-500/15 text-white'
        : 'text-slate-300 hover:text-white hover:bg-white/5'
    }`;

  return (
    <div data-site-scope="company" className="company-site min-h-screen flex flex-col bg-[#FAFAFB] text-slate-900 font-sans antialiased">
      {/* Skip link */}
      <a
        href="#company-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:px-4 focus:py-2.5 focus:rounded-xl focus:bg-white focus:text-slate-900 focus:font-semibold focus:shadow-lg"
      >
        {pl ? 'Przejdź do treści głównej' : 'Skip to main content'}
      </a>

      {/* Corporate Floating Bar Header */}
      <header className="company-header sticky top-0 z-40 bg-[#0B1120]/95 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-[74px] flex items-center justify-between gap-3">
          {/* Logo */}
          <a
            href={companyPath('', locale)}
            onClick={(e) => followCompany(e, '')}
            className="flex items-center gap-2.5 shrink-0 rounded-lg py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
            aria-label="Relok8 Corporate Home (relok8.tech)"
          >
            <img
              src="/relok8-logo-for-light.svg"
              alt="Relok8"
              width={112}
              height={28}
              className="h-7 w-auto block"
            />
            <span className="hidden sm:inline-block font-mono text-[11px] text-indigo-300 border-l border-slate-700 pl-2.5">
              relok8.tech
            </span>
          </a>

          {/* Single-row Desktop Navigation */}
          <nav aria-label={pl ? 'Nawigacja relok8.tech' : 'Relok8 corporate navigation'} className="hidden lg:flex items-center gap-1">
            <a
              href={companyPath('/vision', locale)}
              onClick={(e) => followCompany(e, '/vision')}
              aria-current={activeRoute === 'company-vision' ? 'page' : undefined}
              className={navLinkClass(activeRoute === 'company-vision')}
            >
              {pl ? 'Wizja' : 'Vision'}
            </a>

            {/* Platform Dropdown */}
            <div className="relative" ref={platformMenuRef}>
              <button
                ref={platformTriggerRef}
                type="button"
                onClick={() => setPlatformOpen((prev) => !prev)}
                aria-expanded={platformOpen}
                aria-controls={platformMenuId}
                className={navLinkClass(Boolean(isPlatformRoute))}
              >
                <span>{pl ? 'Platforma' : 'Platform'}</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${platformOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>

              {platformOpen && (
                <div
                  id={platformMenuId}
                  role="group"
                  aria-label={pl ? 'Moduły platformy Relok8' : 'Relok8 platform modules'}
                  className="company-platform-menu absolute left-0 top-full mt-3 w-[min(22rem,calc(100vw-24px))] rounded-2xl p-2.5 z-50 text-left"
                >
                  <a
                    href={companyPath('/platform', locale)}
                    onClick={(e) => followCompany(e, '/platform')}
                    className="company-platform-menu-overview w-full text-left rounded-xl p-3 transition-colors flex items-center justify-between gap-2 mb-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  >
                    <div>
                      <span className="block text-sm font-semibold">
                        {pl ? 'Przegląd platformy' : 'Platform architecture'}
                      </span>
                      <span className="block text-xs">
                        {pl ? 'Pięć połączonych warstw systemu' : 'Five connected layers across the lifecycle'}
                      </span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-indigo-400 shrink-0" aria-hidden="true" />
                  </a>

                  {PLATFORM_MODULES.map((mod) => (
                    <a
                      key={mod.id}
                      href={companyPath(mod.subpath, locale)}
                      onClick={(e) => followCompany(e, mod.subpath)}
                      aria-current={activeRoute === mod.route ? 'page' : undefined}
                      className={`company-platform-menu-item block w-full text-left rounded-xl px-3 py-2.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                        activeRoute === mod.route ? 'is-current' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium">
                          {pl ? mod.namePl : mod.nameEn}
                        </span>
                        <span className="company-platform-domain text-[10px] font-mono">{mod.domainTag}</span>
                      </div>
                      <span className="company-platform-summary block text-xs line-clamp-2 mt-0.5">
                        {pl ? mod.summaryPl : mod.summaryEn}
                      </span>
                    </a>
                  ))}
                </div>
              )}
            </div>

            <a
              href={companyPath('/about', locale)}
              onClick={(e) => followCompany(e, '/about')}
              aria-current={activeRoute === 'company-about' ? 'page' : undefined}
              className={navLinkClass(activeRoute === 'company-about')}
            >
              {pl ? 'O nas' : 'About'}
            </a>

            <a
              href={companyPath('/tenancy', locale)}
              onClick={(e) => followCompany(e, '/tenancy')}
              aria-current={activeRoute === 'company-tenant-os' ? 'page' : undefined}
              className={navLinkClass(activeRoute === 'company-tenant-os')}
            >
              {pl ? 'Zarządzaj najmem' : 'Manage tenancy'}
            </a>

            <a
              href={companyPath('/contact', locale)}
              onClick={(e) => followCompany(e, '/contact')}
              aria-current={activeRoute === 'company-contact' ? 'page' : undefined}
              className={navLinkClass(activeRoute === 'company-contact')}
            >
              {pl ? 'Kontakt' : 'Contact'}
            </a>
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Locale Switch */}
            <div
              role="group"
              aria-label={pl ? 'Język strony' : 'Language selector'}
              className="hidden sm:inline-flex items-center rounded-xl border border-slate-700 bg-slate-900/90 p-0.5"
            >
              {(['en', 'pl'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  aria-pressed={locale === code}
                  onClick={() => onSelectLocale(code)}
                  className={`min-h-9 px-2.5 rounded-lg text-xs font-semibold uppercase transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${
                    locale === code ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>

            <a
              href={marketplaceHome}
              onClick={(e) => followCorporateLink(e, marketplaceHome, closeMenus)}
              className="company-header-cta hidden sm:inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white px-4 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
            >
              <span>{pl ? 'Marketplace' : 'Explore marketplace'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>

            {/* Mobile drawer button */}
            <button
              type="button"
              ref={mobileTriggerRef}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls={mobileDrawerId}
              aria-label={mobileMenuOpen ? (pl ? 'Zamknij menu' : 'Close menu') : (pl ? 'Otwórz menu' : 'Open menu')}
              className="lg:hidden min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl border border-slate-300 text-slate-600 hover:bg-indigo-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div
            id={mobileDrawerId}
            className="company-mobile-drawer lg:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2 text-left max-h-[calc(100dvh-74px)] overflow-y-auto"
          >
            <div className="grid grid-cols-1 gap-1">
              {[
                { label: pl ? 'Strona główna firmy' : 'Company home', subpath: '' as CompanySubpath },
                { label: pl ? 'Wizja' : 'Vision', subpath: '/vision' as CompanySubpath },
                { label: pl ? 'Platforma — Przegląd' : 'Platform Overview', subpath: '/platform' as CompanySubpath },
                ...PLATFORM_MODULES.map((m) => ({
                  label: `  · ${pl ? m.namePl : m.nameEn}`,
                  subpath: m.subpath,
                })),
                { label: pl ? 'O nas' : 'About', subpath: '/about' as CompanySubpath },
                { label: pl ? 'Kontakt' : 'Contact', subpath: '/contact' as CompanySubpath },
              ].map((item) => (
                <a
                  key={item.subpath + item.label}
                  href={companyPath(item.subpath, locale)}
                  onClick={(e) => followCompany(e, item.subpath)}
                  className="min-h-11 w-full text-left px-3 py-2 rounded-xl text-sm font-medium text-slate-700 hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                >
                  {item.label}
                </a>
              ))}

              <a
                href={companyPath('/tenancy', locale)}
                onClick={(e) => followCompany(e, '/tenancy')}
                aria-current={activeRoute === 'company-tenant-os' ? 'page' : undefined}
                className="min-h-11 w-full text-left px-3 py-2 rounded-xl text-sm font-medium text-slate-700 hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
              >
                {pl ? 'Zarządzaj najmem' : 'Manage tenancy'}
              </a>
            </div>

            <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-1 rounded-xl border border-slate-300 p-0.5">
                {(['en', 'pl'] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    aria-pressed={locale === code}
                    onClick={() => onSelectLocale(code)}
                    className={`min-h-9 px-3 rounded-lg text-xs font-semibold uppercase ${
                      locale === code ? 'bg-indigo-600 text-white' : 'text-slate-600'
                    }`}
                  >
                    {code === 'en' ? 'English' : 'Polski'}
                  </button>
                ))}
              </div>
              <a
                href={marketplaceHome}
                onClick={(e) => followCorporateLink(e, marketplaceHome, closeMenus)}
                className="min-h-11 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 text-white px-4 text-xs font-semibold"
              >
                <span>{pl ? 'Przejdź do marketplace' : 'Explore marketplace'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        )}
      </header>

      {/* Main Page Content */}
      <main id="company-main" className="flex-1 text-left">
        {children}
      </main>

      {/* Corporate Footer */}
      <footer className="company-footer bg-[#0B1120] text-slate-300 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-12 text-left">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-10">
            <div className="lg:col-span-2 space-y-4">
              <img
                src="/relok8-logo-for-light.svg"
                alt="Relok8"
                width={120}
                height={30}
                className="h-7 w-auto"
              />
              <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
                {pl
                  ? 'Budujemy warstwę operacyjną dla najmu i życia w mieszkaniu — zaczynając w Polsce, z architekturą gotową na rynki międzynarodowe.'
                  : 'Building the operating system for living and renting—starting in Poland, architected to scale internationally.'}
              </p>
              <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-slate-400">
                <a href={marketplaceHome} onClick={(e) => followCorporateLink(e, marketplaceHome)}>relok8.online</a>
                <span aria-hidden="true">·</span>
                <a href={osPath} onClick={(e) => followCorporateLink(e, osPath)}>relok8.io</a>
                <span aria-hidden="true">·</span>
                <span className="text-indigo-300">relok8.tech</span>
              </div>
            </div>

            <div className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-white">
                {pl ? 'Firma' : 'Company'}
              </h2>
              <ul className="space-y-1.5 text-xs">
                {[
                  { label: pl ? 'Strona główna' : 'Company home', subpath: '' as CompanySubpath },
                  { label: pl ? 'Wizja' : 'Vision', subpath: '/vision' as CompanySubpath },
                  { label: pl ? 'O nas' : 'About Relok8', subpath: '/about' as CompanySubpath },
                  { label: pl ? 'Kontakt' : 'Contact', subpath: '/contact' as CompanySubpath },
                ].map((link) => (
                  <li key={link.label}>
                    <a
                      href={companyPath(link.subpath, locale)}
                      onClick={(e) => followCompany(e, link.subpath)}
                      className="inline-flex items-center min-h-10 text-slate-400 hover:text-white transition-colors"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-white">
                {pl ? 'Platforma' : 'Platform'}
              </h2>
              <ul className="space-y-1.5 text-xs">
                <li>
                  <a
                    href={companyPath('/platform', locale)}
                    onClick={(e) => followCompany(e, '/platform')}
                    className="inline-flex items-center min-h-10 text-slate-400 hover:text-white transition-colors"
                  >
                    {pl ? 'Przegląd architektury' : 'Platform overview'}
                  </a>
                </li>
                {PLATFORM_MODULES.map((mod) => (
                  <li key={mod.id}>
                    <a
                      href={companyPath(mod.subpath, locale)}
                      onClick={(e) => followCompany(e, mod.subpath)}
                      className="inline-flex items-center min-h-10 text-slate-400 hover:text-white transition-colors"
                    >
                      {pl ? mod.namePl : mod.nameEn}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-white">
                {pl ? 'Ekosystem' : 'Ecosystem & Legal'}
              </h2>
              <ul className="space-y-1.5 text-xs">
                <li>
                  <a
                    href={marketplaceHome}
                    onClick={(e) => followCorporateLink(e, marketplaceHome, closeMenus)}
                    className="inline-flex items-center min-h-10 text-slate-400 hover:text-white transition-colors"
                  >
                    {pl ? 'Marketplace (relok8.online)' : 'Explore marketplace (relok8.online)'}
                  </a>
                </li>
                <li>
                  <a
                    href={osPath}
                    onClick={(e) => followCorporateLink(e, osPath, closeMenus)}
                    className="inline-flex items-center min-h-10 text-slate-400 hover:text-white transition-colors"
                  >
                    {pl ? 'Otwórz Relok8 OS (relok8.io)' : 'Open Relok8 OS (relok8.io)'}
                  </a>
                </li>

                <li>
                  <a
                    href={privacyPath}
                    onClick={(e) => followCorporateLink(e, privacyPath, closeMenus)}
                    className="inline-flex items-center min-h-10 text-slate-400 hover:text-white transition-colors"
                  >
                    {pl ? 'Prywatność i RODO' : 'Privacy & RODO'}
                  </a>
                </li>
                <li>
                  <a
                    href={termsPath}
                    onClick={(e) => followCorporateLink(e, termsPath, closeMenus)}
                    className="inline-flex items-center min-h-10 text-slate-400 hover:text-white transition-colors"
                  >
                    {pl ? 'Regulamin' : 'Terms of Service'}
                  </a>
                </li>
                <li>
                  <a
                    href={cookiesPath}
                    onClick={(e) => followCorporateLink(e, cookiesPath, closeMenus)}
                    className="inline-flex items-center min-h-10 text-slate-400 hover:text-white transition-colors"
                  >
                    {pl ? 'Cookies' : 'Cookie policy'}
                  </a>
                </li>
                <li>
                  <a
                    href={marketplacePrivacyPath}
                    onClick={(e) => followCorporateLink(e, marketplacePrivacyPath, closeMenus)}
                    className="inline-flex items-center min-h-10 text-slate-400 hover:text-white transition-colors"
                  >
                    {pl ? 'Prywatność marketplace' : 'Marketplace privacy'}
                  </a>
                </li>
                <li>
                  <a
                    href={marketplaceTermsPath}
                    onClick={(e) => followCorporateLink(e, marketplaceTermsPath, closeMenus)}
                    className="inline-flex items-center min-h-10 text-slate-400 hover:text-white transition-colors"
                  >
                    {pl ? 'Regulamin marketplace' : 'Marketplace terms'}
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
            <div className="space-y-1">
              <p>© 2026 Relok8 · Lublin, Poland · info@relok8.online</p>
              <p className="text-slate-500">
                {pl
                  ? 'Etykiety dostępności odzwierciedlają aktualny stan wdrożenia funkcji platformy.'
                  : 'Readiness labels reflect current implementation state across discovery, operations, AI, and ledger systems.'}
              </p>
            </div>
            <div className="inline-flex flex-wrap items-center gap-x-6 gap-y-2 text-slate-300">
              <span className="inline-flex items-center gap-2">
                <Globe className="w-4 h-4 text-indigo-400" aria-hidden="true" />
                <span>{pl ? 'Polska → Międzynarodowo' : 'Poland → International'}</span>
              </span>
              <a
                href="#company-main"
                onClick={(event) => {
                  event.preventDefault();
                  document.getElementById('company-main')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
                }}
                className="onlo-back-top inline-flex min-h-10 items-center gap-1.5 font-semibold hover:text-white transition-colors"
              >
                {pl ? 'Wróć na górę' : 'Back to top'}
                <ArrowRight className="w-3.5 h-3.5 -rotate-45" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export function CompanySubpageHero({
  route,
  kicker,
  title,
  subtitle,
  status,
  locale = 'en',
  actions,
}: {
  route: RouteType;
  kicker: string;
  title: string;
  subtitle: string;
  status?: ReadinessStatus;
  locale?: 'en' | 'pl';
  actions?: React.ReactNode;
}) {
  const pl = locale === 'pl';
  const seo = COMPANY_SEO[route];
  const breadcrumbLabel = seo ? (pl ? seo.breadcrumbPl : seo.breadcrumbEn) : kicker;

  return (
    <section className="company-subpage-hero bg-[#0B1120] text-white border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-6 text-left">
        <nav aria-label={pl ? 'Ścieżka nawigacji' : 'Breadcrumb'} className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <a
            href={companyPath('', locale)}
            onClick={(e) => {
              e.preventDefault();
              navigateTo(companyPath('', locale));
            }}
            className="hover:text-white transition-colors"
          >
            relok8.tech
          </a>
          <span aria-hidden="true">/</span>
          <span className="text-slate-200 font-medium">{breadcrumbLabel}</span>
        </nav>

        <div className="max-w-3xl space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-indigo-400">
              {kicker}
            </p>
            {status && <ReadinessBadge status={status} locale={locale} />}
          </div>

          <h1 className="font-[var(--font-display)] text-3xl sm:text-5xl font-semibold tracking-tight text-white leading-[1.1]">
            {title}
          </h1>

          <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
            {subtitle}
          </p>

          {actions && <div className="pt-2 flex flex-wrap gap-3">{actions}</div>}
        </div>
      </div>
    </section>
  );
}
