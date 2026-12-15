import React from 'react';
import { ArrowRight, Layers, RefreshCw, ShieldCheck, Globe } from 'lucide-react';
import { companyPath } from '../../utils/domains';
import { navigateTo } from '../../utils/router';
import { CompanySubpageHero } from '../../components/company/CompanyLayout';
import { PropertyDnaIsolationDiagram } from '../../components/company/CompanyVisuals';

export const CompanyVisionPage: React.FC<{ locale: 'en' | 'pl' }> = ({ locale }) => {
  const pl = locale === 'pl';
  const marketplaceUrl = locale === 'pl' ? '/pl' : '/';

  return (
    <div className="text-left">
      <CompanySubpageHero
        route="company-vision"
        locale={locale}
        kicker={pl ? 'Wizja produktu' : 'Company Vision'}
        title={
          pl
            ? 'Koniec ery najmu, w której wszystko zaczyna się od zera.'
            : 'Ending the reset cycle of modern renting.'
        }
        subtitle={
          pl
            ? 'Mieszkanie to długoterminowa infrastruktura fizyczna. Najem to relacja w czasie. Naszym celem jest połączenie obu warstw bez naruszania prywatności lokatorów.'
            : 'An apartment is permanent physical infrastructure; a tenancy is a time-bounded relationship. Relok8 bridges both layers without compromising resident privacy.'
        }
      />

      <section className="bg-white py-16 sm:py-20 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {[
              {
                icon: RefreshCw,
                title: pl ? 'Dlaczego najem się dziś rwie' : 'Why housing resets today',
                body: pl
                  ? 'Gdy szukasz lokalu, korzystasz z portalu. Gdy podpiszesz umowę, przechodzisz na SMS i maile. Gdy chcesz wyjechać wcześniej, znów wracasz do przypadkowych ogłoszeń. Każdy krok gubi dane poprzedniego.'
                  : 'Search happens on classifieds portals, living happens in unstructured messaging apps, and early exits happen on ad-hoc social groups. Every handoff drops context and forces trust to be rebuilt manually.',
              },
              {
                icon: Layers,
                title: pl ? 'Pamięć na poziomie lokalu' : 'Memory anchored at the unit',
                body: pl
                  ? 'Dzięki Property DNA fizyczne cechy lokalu, zasady administracyjne oraz techniczna historia utrzymania pozostają przy mieszkaniu, a nie na prywatnych skrzynkach ustępujących lokatorów.'
                  : 'With Property DNA, unit topology, administrative rules, and structural repair records attach cleanly to the property rather than disappearing with past tenants.',
              },
              {
                icon: ShieldCheck,
                title: pl ? 'Prywatność każdego najemcy' : 'Strict per-tenancy privacy',
                body: pl
                  ? 'Ciągłość lokalu nie może oznaczać wglądu w cudze dokumenty czy rozliczenia. Każdy najem tworzy osobną, szczelnie odizolowaną przestrzeń danych.'
                  : 'Property continuity never means exposing a previous occupant. Each tenancy sits inside an isolated boundary for documents, ledgers, and conversations.',
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div key={card.title} className="rounded-2xl border border-slate-200 bg-[#FAFAFB] p-6 space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h2 className="text-lg font-bold text-slate-900">{card.title}</h2>
                  <p className="text-sm text-slate-600 leading-relaxed">{card.body}</p>
                </div>
              );
            })}
          </div>

          <PropertyDnaIsolationDiagram locale={locale} />
        </div>
      </section>

      <section className="bg-[#FAFAFB] py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-wider text-indigo-700">
              <Globe className="w-4 h-4" aria-hidden="true" />
              <span>{pl ? 'Od Lublina i Polski dalej' : 'From Poland outward'}</span>
            </div>
            <h2 className="font-[var(--font-display)] text-2xl sm:text-3xl font-semibold text-slate-900">
              {pl
                ? 'Rozwiązujemy realny problem w Polsce jako punkt wyjścia dla szerszego rynku.'
                : 'Proving the workflow in Poland before scaling across borders.'}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              {pl
                ? 'Zamiast budować abstrakcyjne narzędzie, zaczęliśmy od najbardziej bolesnego momentu polskiego rynku: legalnego i uporządkowanego przekazania najmu oraz bezpiecznego startu po przeprowadzce.'
                : 'Instead of shipping an abstract dashboard, we anchored first on one of renting’s sharpest friction points in Poland: transparent lease transitions and bilingual clarity between outgoing tenants, incoming renters, and landlords.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <a
              href={companyPath('/platform', locale)}
              onClick={(e) => {
                e.preventDefault();
                navigateTo(companyPath('/platform', locale));
              }}
              className="min-h-11 inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 text-sm font-semibold"
            >
              <span>{pl ? 'Zobacz architekturę platformy' : 'Explore platform architecture'}</span>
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
              <span>{pl ? 'Marketplace relok8.online' : 'Visit relok8.online'}</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
