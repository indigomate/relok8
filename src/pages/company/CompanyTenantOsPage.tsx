import React from 'react';
import { ArrowRight, CheckCircle2, FileText, Home, UserPlus, Wrench } from 'lucide-react';
import { companyPath, domainPath } from '../../utils/domains';
import { navigateTo } from '../../utils/router';
import { CompanySubpageHero } from '../../components/company/CompanyLayout';
import { ProductSurfacePreview } from '../../components/company/CompanyVisuals';

export const CompanyTenantOsPage: React.FC<{ locale: 'en' | 'pl' }> = ({ locale }) => {
  const pl = locale === 'pl';
  const osUrl = domainPath('io', locale);

  return (
    <div className="text-left">
      <CompanySubpageHero
        route="company-tenant-os"
        locale={locale}
        status="partial"
        kicker="Tenant OS · relok8.io"
        title={
          pl
            ? 'Przestrzeń operacyjna dla najemcy — użyteczna od pierwszego dnia.'
            : 'The resident operating system—useful even before a landlord joins.'
        }
        subtitle={
          pl
            ? 'Tenant OS (relok8.io) daje mieszkańcom jedno uporządkowane miejsce na umowę, zgłoszenia usterek, rachunki oraz bezpieczne przygotowanie wcześniejszego przekazania lokalu.'
            : 'Tenant OS turns fragmented renting into a structured home workspace for tenancy terms, issues, private documents, and early handover readiness.'
        }
        actions={
          <a
            href={osUrl}
            onClick={(e) => {
              e.preventDefault();
              navigateTo(osUrl);
            }}
            className="min-h-11 inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 text-sm font-semibold"
          >
            <span>{pl ? 'Otwórz podgląd relok8.io' : 'Open Relok8 OS preview'}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </a>
        }
      />

      <section className="bg-white py-16 sm:py-20 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
          {/* Answer-First GEO Definition */}
          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-6 text-slate-800 space-y-2">
            <h2 className="text-xs font-mono font-bold text-indigo-900 uppercase tracking-wide">
              {pl ? 'Czym jest Tenant OS?' : 'What is Tenant OS?'}
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              {pl
                ? 'Tenant OS (relok8.io) to system operacyjny dla codziennego życia w wynajmowanym lokalu. Pozwala najemcy zarządzać umową, usterkami, opłatami i formalnościami meldunkowymi w jednym miejscu, a w razie konieczności przeprowadzki — płynnie uruchomić bezpieczną procedurę cesji najmu.'
                : 'Tenant OS (relok8.io) is an operating system for everyday residential renting. It provides tenants with a unified workspace to manage active lease terms, maintenance requests, payment tracking, and meldunek registration, with seamless one-click initiation of a lease takeover when relocating early.'}
            </p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 space-y-5">
              <h2 className="font-[var(--font-display)] text-2xl sm:text-3xl font-semibold text-slate-900">
                {pl ? 'Model Tenant-First: bez czekania na właściciela' : 'Tenant-first onboarding without waiting on the landlord'}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {pl
                  ? 'Większość narzędzi najmu wymaga, by najpierw właściciel kupił system. W Relok8 to najemca może zarejestrować swój lokal od razu, przechowywać prywatne dokumenty i zaprosić właściciela dopiero wtedy, gdy będzie gotowy.'
                  : 'Most property software fails renters because it only unlocks if a landlord buys it first. In Tenant OS, a resident can register their home immediately, track tenancy dates and receipts privately, and invite the landlord via a permissioned link at any time.'}
              </p>
              <ul className="space-y-3 text-sm text-slate-700">
                {[
                  {
                    icon: Home,
                    text: pl ? 'Przełącznik mieszkań dla obecnych i przeszłych najmów' : 'Property switcher across current and past tenancies',
                  },
                  {
                    icon: FileText,
                    text: pl ? 'Prywatny sejf dokumentów izolowany per najem' : 'Private tenancy vault strictly scoped away from future renters',
                  },
                  {
                    icon: Wrench,
                    text: pl ? 'Rejestr usterek ze zdjęciami i statusem realizacji' : 'Structured maintenance requests with category and timeline',
                  },
                  {
                    icon: UserPlus,
                    text: pl ? 'Zaproszenie właściciela z jawnym zakresem zgód' : 'Permissioned landlord invitation for approvals & takeover sync',
                  },
                ].map((row) => {
                  const Icon = row.icon;
                  return (
                    <li key={row.text} className="flex items-start gap-2.5">
                      <Icon className="w-4 h-4 text-indigo-600 mt-1 shrink-0" aria-hidden="true" />
                      <span>{row.text}</span>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="lg:col-span-7">
              <ProductSurfacePreview variant="tenant-os" locale={locale} />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-[#FAFAFB] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-2xl">
              <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>{pl ? 'Status realizacji Tenant OS' : 'Implementation status'}</span>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">
                {pl
                  ? 'Częściowo dostępne: widoki Moje miejsce (`/place`) i przegląd Relok8 OS (`/os`) działają dziś w połączeniu z bazą Convex. Pełny boczny interfejs roboczy Tenant OS jest opisany w specyfikacji architektonicznej i znajduje się w trakcie budowy.'
                  : 'Partially available: My Place (/place) and the Relok8 OS workspace (/os) run live against Convex today. The dedicated Tenant OS sidebar layout and solo home onboarding flow are specified in our architecture doc and in development.'}
              </p>
            </div>
            <a
              href={companyPath('/platform/landlord-os', locale)}
              onClick={(e) => {
                e.preventDefault();
                navigateTo(companyPath('/platform/landlord-os', locale));
              }}
              className="min-h-11 inline-flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 text-sm font-semibold shrink-0"
            >
              <span>{pl ? 'Zobacz Landlord OS' : 'Explore Landlord OS'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
