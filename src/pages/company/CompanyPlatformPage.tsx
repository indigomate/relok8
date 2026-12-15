import React from 'react';
import { ArrowRight, Building2, Home, Layers, Sparkles, Wallet } from 'lucide-react';
import { companyPath } from '../../utils/domains';
import { navigateTo } from '../../utils/router';
import { PLATFORM_MODULES } from '../../data/companyContent';
import { CompanySubpageHero } from '../../components/company/CompanyLayout';
import { ConnectedLifecycleDiagram, ReadinessBadge } from '../../components/company/CompanyVisuals';

export const CompanyPlatformPage: React.FC<{ locale: 'en' | 'pl' }> = ({ locale }) => {
  const pl = locale === 'pl';
  const icons = {
    'property-dna': Layers,
    'tenant-os': Home,
    'landlord-os': Building2,
    onlo: Sparkles,
    payments: Wallet,
  } as const;

  return (
    <div className="text-left">
      <CompanySubpageHero
        route="company-platform"
        locale={locale}
        kicker={pl ? 'Platforma Relok8' : 'The Relok8 Platform'}
        title={
          pl
            ? 'Pięć połączonych warstw dla lokalu, najemcy i właściciela.'
            : 'Five connected layers around every home.'
        }
        subtitle={
          pl
            ? 'Każdy produkt w Relok8 rozwiązuje konkretny etap najmu, a jednocześnie zapisuje ustrukturyzowane dane we wspólnym grafie lokalu.'
            : 'Each layer handles a distinct operational job while feeding one coherent property graph across relok8.online, relok8.io, and relok8.tech.'
        }
      />

      <section className="bg-[#FAFAFB] py-16 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-mono font-semibold uppercase tracking-wider text-indigo-600">
              {pl ? 'Interaktywny przepływ cyklu życia' : 'Interactive Lifecycle Flow'}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              {pl ? 'Jak dane przechodzą pomiędzy modułami' : 'How the five layers connect in practice'}
            </h2>
          </div>
          <ConnectedLifecycleDiagram locale={locale} />
        </div>
      </section>

      <section className="bg-white py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              {pl ? 'Wszystkie warstwy platformy i ich obecny status' : 'Core platform products and current readiness'}
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              {pl
                ? 'Wybierz dowolny moduł, aby poznać jego dokładną architekturę, zakres danych i aktualny stan realizacji.'
                : 'Select any layer to inspect its product architecture, privacy boundaries, and honest implementation status.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {PLATFORM_MODULES.map((mod) => {
              const Icon = icons[mod.id];
              return (
                <article
                  key={mod.id}
                  className="rounded-2xl border border-slate-200 bg-[#FAFAFB] p-6 sm:p-7 flex flex-col justify-between space-y-5 hover:border-indigo-300 transition-colors"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <span className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
                          <Icon className="w-5 h-5" aria-hidden="true" />
                        </span>
                        <span className="text-xs font-mono text-slate-500">{mod.domainTag}</span>
                      </div>
                      <ReadinessBadge status={mod.status} locale={locale} />
                    </div>
                    <h3 className="text-xl font-bold text-slate-900">
                      {pl ? mod.namePl : mod.nameEn}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {pl ? mod.summaryPl : mod.summaryEn}
                    </p>
                  </div>

                  <a
                    href={companyPath(mod.subpath, locale)}
                    onClick={(e) => {
                      e.preventDefault();
                      navigateTo(companyPath(mod.subpath, locale));
                    }}
                    className="min-h-11 inline-flex items-center gap-2 text-sm font-semibold text-indigo-700 hover:text-indigo-900"
                  >
                    <span>{pl ? 'Otwórz specyfikację produktu' : 'View product deep dive'}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </a>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
