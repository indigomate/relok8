import React from 'react';
import {
  ArrowRight,
  Building2,
  Check,
  Code2,
  Compass,
  Globe,
  Home,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { companyPath, domainPath } from '../../utils/domains';
import { navigateTo } from '../../utils/router';
import { PLATFORM_MODULES } from '../../data/companyContent';
import {
  ConnectedLifecycleDiagram,
  HeroPlatformStackVisual,
  IconsSummaryRow,
  ReadinessBadge,
} from '../../components/company/CompanyVisuals';

interface PageProps {
  locale: 'en' | 'pl';
}

export const CompanyHomePage: React.FC<PageProps> = ({ locale }) => {
  const pl = locale === 'pl';
  const marketplaceUrl = locale === 'pl' ? '/pl' : '/';
  const osUrl = domainPath('io', locale);

  const problems = [
    {
      num: '01',
      title: pl ? 'Poszukiwanie i najem to osobne światy' : 'Discovery is disconnected from living',
      body: pl
        ? 'Portale ogłoszeniowe kończą swoją rolę w dniu podpisania umowy. Wszystko po wprowadzeniu przenosi się na czaty, PDF-y i arkusze.'
        : 'Rental portals disappear the day you move in. Everything after key handover falls into fragmented chats, folders, and spreadsheets.',
    },
    {
      num: '02',
      title: pl ? 'Każda zmiana najemcy resetuje mieszkanie' : 'Every move resets the home from zero',
      body: pl
        ? 'Gdy lokator wyprowadza się wcześniej lub kończy najem, wiedza o lokalu, usterkach i warunkach znika — a kolejna osoba zaczyna od zera.'
        : 'When a tenant moves out early or transfers a lease, unit knowledge, maintenance history, and context vanish instead of carrying forward.',
    },
    {
      num: '03',
      title: pl ? 'Brak wspólnej struktury zaufania' : 'Landlords and tenants lack shared records',
      body: pl
        ? 'Pytania o czynsz, kaucję, meldunek i zgodę na cesję powtarzają się w dziesiątkach wiadomości bez przejrzystego procesu akceptacji.'
        : 'Rent terms, deposit expectations, registration rules, and handover consent are renegotiated ad hoc in scattered threads without clear sign-off.',
    },
    {
      num: '04',
      title: pl ? 'Najem międzynarodowy dokłada barier' : 'Cross-border renting multiplies friction',
      body: pl
        ? 'Studenci zagraniczni i ekspaci w Polsce zmagają się z barierą języka, niezrozumiałym słownictwem prawnym i brakiem ustrukturyzowanych wyjaśnień.'
        : 'International students and movers face language barriers, unfamiliar local terms like czynsz or meldunek, and zero trustworthy operational guidance.',
    },
  ];

  const comparisonRows = [
    {
      criterion: pl ? 'Po wprowadzeniu się do mieszkania' : 'After move-in',
      traditional: pl ? 'Portal zamyka ogłoszenie; brak wsparcia najmu' : 'Portals stop at the signed inquiry; zero ongoing tools',
      relok8: pl ? 'Ten sam ekosystem prowadzi wprost do Tenant OS i Landlord OS' : 'Bridges straight into Tenant OS & Landlord OS on relok8.io',
    },
    {
      criterion: pl ? 'Wcześniejsza wyprowadzka i cesja' : 'Early exit & lease transfers',
      traditional: pl ? 'Ogłoszenia na grupach bez zgody i struktury' : 'Informal social posts without landlord permissions',
      relok8: pl ? 'Ustrukturyzowane przejęcie najmu ze zgodą właściciela' : 'Permissioned lease-takeover flow with explicit landlord sign-off',
    },
    {
      criterion: pl ? 'Historia i pamięć lokalu' : 'Property memory',
      traditional: pl ? 'Reset przy każdej zmianie najemcy' : 'Lost completely between tenancies',
      relok8: pl ? 'Trwałe Property DNA z izolacją danych prywatnych lokatorów' : 'Persistent Property DNA with strict per-tenancy privacy isolation',
    },
    {
      criterion: pl ? 'Narzędzie dla najemcy bez właściciela' : 'Tenant utility if landlord has not joined',
      traditional: pl ? 'Narzędzie nie działa, dopóki właściciel nie kupi abonamentu' : 'Useless unless landlord configures software first',
      relok8: pl ? 'Tenant-first: najemca korzysta od razu i zaprasza właściciela później' : 'Tenant-first onboarding; landlord joins via permissioned invite anytime',
    },
    {
      criterion: pl ? 'Wsparcie językowe i merytoryczne' : 'Language & guidance',
      traditional: pl ? 'Brak tłumaczeń i kontekstowych wyjaśnień' : 'Static monolingual text and unverified forum advice',
      relok8: pl ? 'Dwujęzyczne UI (EN/PL) i Onlo AI oparty na zweryfikowanych źródłach' : 'Bilingual EN/PL product + Onlo AI grounded in verified knowledge',
    },
  ];

  const trustPrinciples = [
    {
      icon: Lock,
      title: pl ? 'Ścisła izolacja najmu' : 'Strict tenancy isolation',
      desc: pl
        ? 'Dokumenty, rozliczenia i rozmowy jednego najemcy nigdy nie są widoczne dla przyszłych ani poprzednich lokatorów tego samego mieszkania.'
        : 'Documents, payment logs, and threads from one tenancy never leak to previous or future occupants of the same address.',
    },
    {
      icon: ShieldCheck,
      title: pl ? 'Uprawnienia oparte na rolach' : 'Role-bound access control',
      desc: pl
        ? 'Każda relacja (najemca, właściciel, zarządca) ma jawnie przypisane uprawnienia i zapisywany w audycie ślad decyzji.'
        : 'Every stakeholder relationship carries explicit permissions (advertising, candidate approval, handover) with append-only audit logs.',
    },
    {
      icon: Sparkles,
      title: pl ? 'Przejrzysta gotowość funkcji' : 'Honest readiness labeling',
      desc: pl
        ? 'Jasno rozróżniamy moduły działające dzisiaj od architektury w budowie i planowanych rozliczeń — bez ukrytych symulacji.'
        : 'We explicitly label what is live today versus in development or planned—including clearly stating when online checkout is not yet enabled.',
    },
    {
      icon: Code2,
      title: pl ? 'Otwarta warstwa API i webhooków' : 'Public OpenAPI & webhooks',
      desc: pl
        ? 'Klucze Bearer API z hashowaniem oraz podpisane webhooki HMAC-SHA256 łączą infrastrukturę Relok8 z zewnętrznymi narzędziami.'
        : 'Hashed Bearer credentials and HMAC-SHA256 signed webhooks connect Relok8 property and tenancy events to partner workflows.',
    },
  ];

  return (
    <div className="text-left">
      {/* 1. HERO SECTION (Dark Midnight Navy editorial band) */}
      <section className="relative bg-[#0B1120] text-white overflow-hidden border-b border-slate-800">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 75% 55% at 70% 15%, rgba(99, 102, 241, 0.22), transparent 70%), radial-gradient(ellipse 50% 40% at 15% 85%, rgba(167, 139, 250, 0.14), transparent 65%)',
          }}
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24 lg:py-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <p className="text-xs font-mono font-semibold uppercase tracking-[0.16em] text-indigo-400">
                relok8.tech · {pl ? 'Infrastruktura najmu' : 'Housing Infrastructure'}
              </p>
              <h1 className="font-[var(--font-display)] text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold tracking-tight text-white leading-[1.06]">
                {pl
                  ? 'System operacyjny dla najmu i życia w mieszkaniu.'
                  : 'The operating system for living and renting.'}
              </h1>
              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                {pl
                  ? 'Relok8 łączy poszukiwanie mieszkania, przejęcie najmu, codzienne operacje lokatorów i właścicieli oraz trwałą dokumentację lokalu w jednej spójnej infrastrukturze — zaczynając w Polsce.'
                  : 'Relok8 connects housing search, lease transitions, daily tenant and landlord operations, and structured property records into one connected infrastructure—starting in Poland.'}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href={companyPath('/platform', locale)}
                  onClick={(e) => {
                    e.preventDefault();
                    navigateTo(companyPath('/platform', locale));
                  }}
                  className="min-h-12 inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
                >
                  <span>{pl ? 'Poznaj platformę' : 'Explore the platform'}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>

                <a
                  href={marketplaceUrl}
                  onClick={(e) => {
                    e.preventDefault();
                    navigateTo(marketplaceUrl);
                  }}
                  className="min-h-12 inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-900/70 hover:bg-slate-800 text-white px-6 py-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                >
                  <span>{pl ? 'Otwórz relok8.online' : 'Visit relok8.online'}</span>
                </a>
              </div>

              <IconsSummaryRow locale={locale} />
            </div>

            <div className="lg:col-span-6">
              <HeroPlatformStackVisual locale={locale} />
            </div>
          </div>
        </div>
      </section>

      {/* 2. THE BIGGER PROBLEM */}
      <section className="bg-white py-16 sm:py-24 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
          <div className="max-w-3xl space-y-3">
            <p className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-indigo-600">
              01 · {pl ? 'Skala problemu' : 'The bigger problem'}
            </p>
            <h2 className="font-[var(--font-display)] text-2xl sm:text-4xl font-semibold tracking-tight text-slate-900 leading-tight">
              {pl
                ? 'Rynek najmu jest rozproszony między portale, komunikatory i arkusze.'
                : 'Renting breaks down the moment the listing disappears.'}
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">
              {pl
                ? 'Dzisiejsze narzędzia obsługują jedynie sam moment ogłoszenia. Cała reszta — przekazanie lokalu, zgody, usterki i historia mieszkania — nie ma wspólnego domu.'
                : 'Existing tools treat housing as a one-off classifieds transaction. Everything that defines real renting—early moves, approvals, repairs, and unit continuity—is left fragmented.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {problems.map((p) => (
              <article
                key={p.num}
                className="rounded-2xl border border-slate-200 bg-[#FAFAFB] p-6 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <span className="font-mono text-xs font-semibold text-indigo-600">{p.num}</span>
                  <h3 className="text-base font-bold text-slate-900 leading-snug">{p.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{p.body}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 3. THE RELOK8 VISION */}
      <section className="bg-[#FAFAFB] py-16 sm:py-24 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-indigo-600">
                02 · {pl ? 'Wizja Relok8' : 'The Relok8 vision'}
              </p>
              <h2 className="font-[var(--font-display)] text-2xl sm:text-4xl font-semibold tracking-tight text-slate-900 leading-tight">
                {pl
                  ? 'Jedna ciągła infrastruktura na cały cykl życia mieszkania.'
                  : 'One connected lifecycle across search, living, and handover.'}
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">
                {pl
                  ? 'Przejście z jednego etapu najmu do kolejnego nie powinno oznaczać utraty kontekstu ani zaufania.'
                  : 'Moving into a home, operating it day to day, and transitioning cleanly to the next resident should share a single canonical foundation.'}
              </p>
            </div>
            <a
              href={companyPath('/vision', locale)}
              onClick={(e) => {
                e.preventDefault();
                navigateTo(companyPath('/vision', locale));
              }}
              className="min-h-11 inline-flex items-center gap-2 text-sm font-semibold text-indigo-700 hover:text-indigo-900 shrink-0"
            >
              <span>{pl ? 'Przeczytaj pełną wizję' : 'Read our full vision'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>

          <ConnectedLifecycleDiagram locale={locale} />
        </div>
      </section>

      {/* 4. CONNECTED ECOSYSTEM ACROSS THREE DOMAINS */}
      <section className="bg-white py-16 sm:py-24 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-indigo-600">
              03 · {pl ? 'Ekosystem trzech domen' : 'Connected ecosystem'}
            </p>
            <h2 className="font-[var(--font-display)] text-2xl sm:text-4xl font-semibold tracking-tight text-slate-900 leading-tight">
              {pl
                ? 'Trzy wyspecjalizowane domeny. Jedna spójna architektura.'
                : 'Three focused environments backed by one unified system.'}
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* .online */}
            <div className="rounded-2xl border border-slate-200 bg-[#FAFAFB] p-6 sm:p-7 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-bold text-indigo-700">relok8.online</span>
                  <ReadinessBadge status="available" locale={locale} />
                </div>
                <h3 className="text-xl font-bold text-slate-900">
                  {pl ? 'Marketplace i przejęcia najmu' : 'Marketplace & Lease Transitions'}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {pl
                    ? 'Dwujęzyczna (EN/PL) platforma odkrywania pokoi i mieszkań oraz koordynacji przejęcia umowy najmu w Polsce — bez prowizji agencyjnych i za zgodą właściciela.'
                    : 'Bilingual discovery and peer-to-peer lease-takeover coordination across Poland—no agency commission, direct landlord approval workflows, and Onlo Q&A.'}
                </p>
              </div>
              <a
                href={marketplaceUrl}
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo(marketplaceUrl);
                }}
                className="min-h-11 inline-flex items-center gap-2 text-sm font-semibold text-indigo-700 hover:text-indigo-900"
              >
                <span>{pl ? 'Otwórz marketplace' : 'Explore relok8.online'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>

            {/* .io */}
            <div className="rounded-2xl border border-slate-200 bg-[#FAFAFB] p-6 sm:p-7 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-bold text-violet-700">relok8.io</span>
                  <ReadinessBadge status="partial" locale={locale} />
                </div>
                <h3 className="text-xl font-bold text-slate-900">
                  {pl ? 'Relok8 OS (Tenant & Landlord)' : 'Relok8 Operating System'}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {pl
                    ? 'Przestrzeń operacyjna po wprowadzeniu się: Tenant OS dla codziennego najmu oraz Landlord OS do zarządzania relacjami, usterkami i przekazaniami.'
                    : 'Dedicated resident and landlord workspace for post-move-in tenancy management, maintenance tracking, isolated documents, and approval workflows.'}
                </p>
              </div>
              <a
                href={osUrl}
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo(osUrl);
                }}
                className="min-h-11 inline-flex items-center gap-2 text-sm font-semibold text-indigo-700 hover:text-indigo-900"
              >
                <span>{pl ? 'Zobacz podgląd Relok8 OS' : 'Open Relok8 OS preview'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>

            {/* .tech */}
            <div className="rounded-2xl border border-slate-800 bg-[#111827] text-white p-6 sm:p-7 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-bold text-indigo-300">relok8.tech</span>
                  <ReadinessBadge status="available" locale={locale} />
                </div>
                <h3 className="text-xl font-bold text-white">
                  {pl ? 'Platforma, wizja i infrastruktura' : 'Platform, Vision & Infrastructure'}
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {pl
                    ? 'Dom korporacyjny i techniczny Relok8: pełna architektura Property DNA, kierunek rozwoju produktów oraz otwarty portal API i webhooków.'
                    : 'Home of Relok8 company vision, product architecture across all five platform layers, trust principles, and our public Developer API portal.'}
                </p>
              </div>
              <a
                href={companyPath('/technology', locale)}
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo(companyPath('/technology', locale));
                }}
                className="min-h-11 inline-flex items-center gap-2 text-sm font-semibold text-indigo-300 hover:text-white"
              >
                <span>{pl ? 'Technologia i portal API' : 'Explore technology & APIs'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 5. PLATFORM ARCHITECTURE: FIVE CORE MODULES */}
      <section className="bg-[#0B1120] text-white py-16 sm:py-24 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-indigo-400">
                04 · {pl ? 'Architektura platformy' : 'Platform architecture'}
              </p>
              <h2 className="font-[var(--font-display)] text-2xl sm:text-4xl font-semibold tracking-tight text-white leading-tight">
                {pl
                  ? 'Pięć połączonych warstw zbudowanych wokół jednego lokalu.'
                  : 'Five connected capabilities anchored to one property graph.'}
              </h2>
            </div>
            <a
              href={companyPath('/platform', locale)}
              onClick={(e) => {
                e.preventDefault();
                navigateTo(companyPath('/platform', locale));
              }}
              className="min-h-11 inline-flex items-center gap-2 text-sm font-semibold text-indigo-300 hover:text-white shrink-0"
            >
              <span>{pl ? 'Zobacz cały przegląd platformy' : 'View platform overview'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {PLATFORM_MODULES.map((mod) => {
              const iconMap = {
                'property-dna': Layers,
                'tenant-os': Home,
                'landlord-os': Building2,
                onlo: Sparkles,
                payments: Wallet,
              } as const;
              const Icon = iconMap[mod.id];
              return (
                <article
                  key={mod.id}
                  className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 flex flex-col justify-between space-y-6 hover:border-indigo-500/60 transition-colors"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 flex items-center justify-center">
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <ReadinessBadge status={mod.status} locale={locale} />
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] font-mono text-slate-400">{mod.domainTag}</p>
                      <h3 className="text-lg font-bold text-white">
                        {pl ? mod.namePl : mod.nameEn}
                      </h3>
                    </div>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      {pl ? mod.summaryPl : mod.summaryEn}
                    </p>
                  </div>

                  <a
                    href={companyPath(mod.subpath, locale)}
                    onClick={(e) => {
                      e.preventDefault();
                      navigateTo(companyPath(mod.subpath, locale));
                    }}
                    className="min-h-11 inline-flex items-center gap-2 text-sm font-semibold text-indigo-300 hover:text-white"
                  >
                    <span>
                      {pl ? `Poznaj ${mod.namePl}` : `Explore ${mod.nameEn}`}
                    </span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </a>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. WHY RELOK8 IS DIFFERENT */}
      <section className="bg-white py-16 sm:py-24 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-indigo-600">
              05 · {pl ? 'Dlaczego Relok8' : 'Why Relok8 is different'}
            </p>
            <h2 className="font-[var(--font-display)] text-2xl sm:text-4xl font-semibold tracking-tight text-slate-900 leading-tight">
              {pl
                ? 'Nie budujemy kolejnej tablicy ogłoszeń.'
                : 'Built as infrastructure, not another classifieds feed.'}
            </h2>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="w-full min-w-[640px] text-left border-collapse">
              <caption className="sr-only">
                {pl
                  ? 'Porównanie tradycyjnych portali i narzędzi z architekturą Relok8'
                  : 'Comparison between traditional rental portals and Relok8'}
              </caption>
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-700">
                  <th scope="col" className="py-4 px-5 w-1/4">
                    {pl ? 'Obszar' : 'Dimension'}
                  </th>
                  <th scope="col" className="py-4 px-5 w-[37.5%]">
                    {pl ? 'Tradycyjne portale i arkusze' : 'Traditional portals & manual tools'}
                  </th>
                  <th scope="col" className="py-4 px-5 w-[37.5%] text-indigo-700 bg-indigo-50/60">
                    Relok8
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {comparisonRows.map((row) => (
                  <tr key={row.criterion}>
                    <th scope="row" className="py-4 px-5 font-semibold text-slate-900 align-top">
                      {row.criterion}
                    </th>
                    <td className="py-4 px-5 text-slate-600 align-top">
                      <span className="inline-flex items-start gap-2">
                        <X className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" aria-hidden="true" />
                        <span>{row.traditional}</span>
                      </span>
                    </td>
                    <td className="py-4 px-5 text-slate-900 bg-indigo-50/30 font-medium align-top">
                      <span className="inline-flex items-start gap-2">
                        <Check className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" aria-hidden="true" />
                        <span>{row.relok8}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 7. INTERNATIONAL VISION STARTING IN POLAND */}
      <section className="bg-[#FAFAFB] py-16 sm:py-24 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-indigo-600">
              06 · {pl ? 'Z Polski w świat' : 'International vision'}
            </p>
            <h2 className="font-[var(--font-display)] text-2xl sm:text-4xl font-semibold tracking-tight text-slate-900 leading-tight">
              {pl
                ? 'Zaczynamy w Polsce — projektujemy z myślą o każdym mieście uniwersyteckim i mobilnym najmie.'
                : 'Starting in Poland. Architected for global urban renting.'}
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">
              {pl
                ? 'Relok8 powstaje z Lublina i obsługuje dziś lokalnych oraz zagranicznych najemców w głównych miastach Polski — Warszawie, Krakowie, Wrocławiu, Gdańsku, Lublinie i Poznaniu. Nasz model danych od początku oddziela zasady krajowe (np. czynsz czy meldunek) od uniwersalnego rdzenia Property DNA.'
                : 'Built from Lublin, Poland, Relok8 serves local and international renters across major Polish cities today—Warsaw, Kraków, Wrocław, Gdańsk, Lublin, and Poznań. Under the hood, localized housing knowledge is cleanly separated from our country-agnostic Property DNA core so expansion requires configuration, not rewrites.'}
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <ReadinessBadge status="available" locale={locale} />
              <span className="text-xs font-mono text-slate-600 self-center">
                {pl ? 'Polska (EN/PL)' : 'Poland live (EN/PL)'}
              </span>
              <span aria-hidden="true" className="text-slate-300 self-center">·</span>
              <ReadinessBadge status="planned" locale={locale} />
              <span className="text-xs font-mono text-slate-600 self-center">
                {pl ? 'Kolejne rynki UE' : 'Additional European cities'}
              </span>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              {
                icon: Compass,
                title: pl ? 'Lokalna specyfika' : 'Country-aware housing rules',
                text: pl
                  ? 'Specyfika polskiego najmu (cesja, kaucja, czynsz, meldunek) wbudowana w bazę wiedzy Onlo.'
                  : 'Local lease terminology, deposit rules, and registration guidance modeled cleanly per jurisdiction.',
              },
              {
                icon: Globe,
                title: pl ? 'Dwujęzyczność od startu' : 'Bilingual by default',
                text: pl
                  ? 'Właściciel rozmawia po polsku, najemca po angielsku — platforma zmniejsza tarcia komunikacyjne.'
                  : 'Landlords and international movers collaborate without translation confusion or guesswork.',
              },
              {
                icon: Users,
                title: pl ? 'Najemcy lokalni i mobilni' : 'Local & mobile populations',
                text: pl
                  ? 'Obsługujemy zarówno studentów i młode osoby z Polski, jak i przyjezdnych specjalistów oraz ekspatów.'
                  : 'Designed equally for domestic renters, university students, and incoming international residents.',
              },
              {
                icon: Building2,
                title: pl ? 'Skalowalny graf lokali' : 'Portable unit graph',
                text: pl
                  ? 'Property DNA wykorzystuje ustandaryzowane kody krajów, waluty i role najmu.'
                  : 'Canonical properties store country codes, currencies, and role models ready for cross-border rollout.',
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div key={card.title} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2.5">
                  <Icon className="w-5 h-5 text-indigo-600" aria-hidden="true" />
                  <h3 className="text-sm font-bold text-slate-900">{card.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{card.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. TECHNOLOGY & TRUST */}
      <section className="bg-white py-16 sm:py-24 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-indigo-600">
                07 · {pl ? 'Technologia i zaufanie' : 'Technology & trust'}
              </p>
              <h2 className="font-[var(--font-display)] text-2xl sm:text-4xl font-semibold tracking-tight text-slate-900 leading-tight">
                {pl
                  ? 'Prywatność, kontrola uprawnień i brak sztucznych obietnic.'
                  : 'Privacy isolation, permissioned access, and honest engineering.'}
              </h2>
            </div>
            <a
              href={companyPath('/technology', locale)}
              onClick={(e) => {
                e.preventDefault();
                navigateTo(companyPath('/technology', locale));
              }}
              className="min-h-11 inline-flex items-center gap-2 text-sm font-semibold text-indigo-700 hover:text-indigo-900 shrink-0"
            >
              <span>{pl ? 'Szczegóły architektury technicznej' : 'Read technical architecture'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {trustPrinciples.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="rounded-2xl border border-slate-200 bg-[#FAFAFB] p-6 space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 9. FINAL CTA */}
      <section className="bg-[#111827] text-white py-16 sm:py-24">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-6">
          <h2 className="font-[var(--font-display)] text-3xl sm:text-5xl font-semibold tracking-tight text-white leading-tight">
            {pl ? 'Budujemy lepszy fundament dla najmu.' : 'Building a better foundation for housing.'}
          </h2>
          <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
            {pl
              ? 'Niezależnie od tego, czy szukasz pokoju w Polsce, przejmujesz najem, zarządzasz mieszkaniami czy integrujesz się przez API — poznaj nasz ekosystem.'
              : 'Whether you are searching for a room, transitioning an active lease, operating units, or integrating via API—explore the Relok8 stack.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <a
              href={companyPath('/platform', locale)}
              onClick={(e) => {
                e.preventDefault();
                navigateTo(companyPath('/platform', locale));
              }}
              className="min-h-12 inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-3 text-sm font-semibold transition-colors"
            >
              <span>{pl ? 'Poznaj platformę' : 'Explore platform'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
            <a
              href={marketplaceUrl}
              onClick={(e) => {
                e.preventDefault();
                navigateTo(marketplaceUrl);
              }}
              className="min-h-12 inline-flex items-center gap-2 rounded-xl border border-slate-600 hover:bg-slate-800 text-white px-6 py-3 text-sm font-semibold transition-colors"
            >
              <span>{pl ? 'Otwórz relok8.online' : 'Explore relok8.online'}</span>
            </a>
            <a
              href={companyPath('/contact', locale)}
              onClick={(e) => {
                e.preventDefault();
                navigateTo(companyPath('/contact', locale));
              }}
              className="min-h-12 inline-flex items-center gap-2 rounded-xl text-slate-300 hover:text-white px-5 py-3 text-sm font-semibold transition-colors"
            >
              <span>{pl ? 'Skontaktuj się' : 'Contact us'}</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
