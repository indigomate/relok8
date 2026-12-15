import React from 'react';
import { ArrowRight, Compass, Globe, Layers, MapPin } from 'lucide-react';
import { companyPath } from '../../utils/domains';
import { navigateTo } from '../../utils/router';
import { CompanySubpageHero } from '../../components/company/CompanyLayout';

export const CompanyAboutPage: React.FC<{ locale: 'en' | 'pl' }> = ({ locale }) => {
  const pl = locale === 'pl';
  const marketplaceUrl = locale === 'pl' ? '/pl' : '/';

  return (
    <div className="text-left">
      <CompanySubpageHero
        route="company-about"
        locale={locale}
        kicker={pl ? 'O firmie' : 'About Relok8'}
        title={
          pl
            ? 'Budowane z Polski, aby rynek najmu działał jak jeden spójny system.'
            : 'Built in Poland to turn fragmented renting into connected housing infrastructure.'
        }
        subtitle={
          pl
            ? 'Relok8 wywodzi się z realnych wyzwań studentów, mobilnych pracowników i prywatnych właścicieli mieszkań w Lublinie i całej Polsce.'
            : 'Relok8 began from the practical realities facing students, international movers, and independent landlords across Lublin and Poland.'
        }
      />

      <section className="bg-white py-16 sm:py-20 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-7 space-y-5 text-sm sm:text-base text-slate-700 leading-relaxed">
              <h2 className="font-[var(--font-display)] text-2xl sm:text-3xl font-semibold text-slate-900">
                {pl ? 'Dlaczego powstaliśmy' : 'Why we started building Relok8'}
              </h2>
              <p>
                {pl
                  ? 'Kiedy najemca w Polsce musi wyprowadzić się przed końcem umowy, często staje przed murem: wysokimi kosztami zerwania najmu, barierą językową w rozmowie z właścicielem lub chaotycznym szukaniem zastępstwa w mediach społecznościowych. Z kolei właściciele boją się przypadkowych zmian lokatorów bez przejrzystej weryfikacji.'
                  : 'Across Polish university and commuter cities, leaving a lease early—or arriving from abroad to take one over—meant navigating social-media groups, inconsistent translations, and opaque landlord approvals. Owners, meanwhile, lacked a clean way to review replacements without losing control of their apartments.'}
              </p>
              <p>
                {pl
                  ? 'Zamiast budować kolejną tablicę ogłoszeń, od początku projektowaliśmy głębszą infrastrukturę: marketplace przejęć (`relok8.online`) połączony ze środowiskiem operacyjnym (`relok8.io`) oraz wspólnym modelem Property DNA i otwartym API (`relok8.tech`).'
                  : 'Rather than adding another classifieds feed, we structured Relok8 as a layered system: a bilingual discovery and transition marketplace (relok8.online), an operating workspace for ongoing tenancy life (relok8.io), and canonical Property DNA with developer infrastructure (relok8.tech).'}
              </p>
            </div>

            <div className="lg:col-span-5 space-y-4">
              {[
                {
                  icon: MapPin,
                  title: pl ? 'Punkt startowy: Lublin i główne miasta Polski' : 'Origin: Lublin & major Polish cities',
                  desc: pl
                    ? 'Aktywna obecność rynkowa w Warszawie, Krakowie, Wrocławiu, Gdańsku, Lublinie i Poznaniu.'
                    : 'Active marketplace coverage for Warsaw, Kraków, Wrocław, Gdańsk, Lublin, and Poznań.',
                },
                {
                  icon: Compass,
                  title: pl ? 'Zasada jasnych faktów' : 'Direct transparency first',
                  desc: pl
                    ? 'Nie obiecujemy efektów prawnych ani płatności, których jeszcze nie włączyliśmy. Każda funkcja posiada jawny status.'
                    : 'We never claim unbuilt capabilities or unverified metrics. Live features and planned modules are always clearly distinguished.',
                },
                {
                  icon: Layers,
                  title: pl ? 'Projekt długoterminowy' : 'Long-term product architecture',
                  desc: pl
                    ? 'Najpierw rozwiązać przejęcia i przejrzystość w Polsce, następnie rozbudować pełny system operacyjny najmu dla kolejnych krajów.'
                    : 'Solve lease transitions and bilingual clarity in Poland first, then deepen full tenancy operations for international expansion.',
                },
                {
                  icon: Globe,
                  title: pl ? 'Otwarte podejście do współpracy' : 'Open ecosystem collaboration',
                  desc: pl
                    ? 'Współpracujemy z najemcami, właścicielami, zarządcami oraz zespołami technologicznymi przez otwarte standardy.'
                    : 'Working directly with tenants, independent landlords, portfolio operators, and integration partners.',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="rounded-2xl border border-slate-200 bg-[#FAFAFB] p-5 flex items-start gap-3.5">
                    <Icon className="w-5 h-5 text-indigo-600 mt-0.5 shrink-0" aria-hidden="true" />
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                      <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 flex flex-wrap gap-3">
            <a
              href={companyPath('/contact', locale)}
              onClick={(e) => {
                e.preventDefault();
                navigateTo(companyPath('/contact', locale));
              }}
              className="min-h-11 inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 text-sm font-semibold"
            >
              <span>{pl ? 'Skontaktuj się z zespołem' : 'Contact the Relok8 team'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
            <a
              href={marketplaceUrl}
              onClick={(e) => {
                e.preventDefault();
                navigateTo(marketplaceUrl);
              }}
              className="min-h-11 inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 px-5 py-2.5 text-sm font-semibold"
            >
              <span>{pl ? 'Otwórz relok8.online' : 'Visit relok8.online'}</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
