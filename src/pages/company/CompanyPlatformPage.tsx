import React from 'react';
import { ArrowUpRight, Brain, Building2, Home, Layers, Wallet } from 'lucide-react';
import { companyPath } from '../../utils/domains';
import { navigateTo } from '../../utils/router';
import { PLATFORM_MODULES } from '../../data/companyContent';
import { CompanySubpageHero } from '../../components/company/CompanyLayout';
import { ReadinessBadge } from '../../components/company/CompanyVisuals';

export const CompanyPlatformPage: React.FC<{ locale: 'en' | 'pl' }> = ({ locale }) => {
  const pl = locale === 'pl';
  const icons = {
    'property-dna': Layers,
    'tenant-os': Home,
    'landlord-os': Building2,
    onlo: Brain,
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
            ? 'Każdy produkt rozwiązuje konkretny etap najmu, a razem tworzą spójny obraz lokalu.'
            : 'Each product handles one part of renting. Together, they keep the home, its people, and each handover connected.'
        }
      />

      <section className="relative overflow-hidden border-b border-slate-200 bg-[radial-gradient(ellipse_at_82%_4%,rgba(99,102,241,0.10),transparent_35%),linear-gradient(180deg,#f7f8fc,#fff_55%)] py-12 sm:py-16">
        <div className="mx-auto max-w-7xl space-y-7 px-4 sm:px-6 sm:space-y-9">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-mono font-semibold uppercase tracking-[0.16em] text-indigo-600">
                {pl ? 'Jeden system · pięć produktów' : 'One system · five products'}
              </p>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {pl ? 'Wybierz warstwę. Zobacz, jak łączy się z domem.' : 'Pick a layer. See how it connects to the home.'}
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-slate-600">
              {pl
                ? 'Najważniejsze funkcje są widoczne od razu; szczegóły architektury pozostają na osobnych stronach.'
                : 'A clear overview first; each product page holds the deeper architecture and current readiness.'}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 md:auto-rows-[220px] md:grid-cols-6 lg:auto-rows-[238px] lg:grid-cols-12">
            {PLATFORM_MODULES.map((mod) => {
              const Icon = icons[mod.id];
              const isAnchor = mod.id === 'property-dna';
              const path = companyPath(mod.subpath, locale);
              return (
                <a
                  key={mod.id}
                  href={path}
                  onClick={(event) => {
                    event.preventDefault();
                    navigateTo(path);
                  }}
                  className={`group relative flex min-h-[218px] flex-col overflow-hidden rounded-[24px] border border-slate-200/90 bg-white p-5 shadow-[0_12px_36px_-30px_rgba(15,23,42,0.42)] transition duration-300 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-[0_24px_50px_-34px_rgba(79,70,229,0.45)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 motion-reduce:transform-none motion-reduce:transition-none md:min-h-0 md:p-6 ${
                    isAnchor
                      ? 'md:col-span-6 lg:col-span-6 lg:row-span-2'
                      : 'md:col-span-3 lg:col-span-3'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className={`grid h-10 w-10 place-items-center rounded-[14px] border ${isAnchor ? 'border-indigo-100 bg-indigo-50 text-indigo-700' : 'border-slate-200 bg-slate-50 text-slate-700'}`}>
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <ReadinessBadge status={mod.status} locale={locale} />
                  </div>

                  <div className="mt-5 space-y-2">
                    <p className="text-[10px] font-mono font-semibold uppercase tracking-[0.14em] text-slate-400">{mod.domainTag}</p>
                    <h3 className={`font-semibold tracking-tight text-slate-950 ${isAnchor ? 'text-2xl sm:text-3xl' : 'text-lg'}`}>
                      {pl ? mod.namePl : mod.nameEn}
                    </h3>
                    <p className={`max-w-prose text-sm leading-relaxed text-slate-600 ${isAnchor ? 'line-clamp-3' : 'line-clamp-2'}`}>
                      {pl ? mod.summaryPl : mod.summaryEn}
                    </p>
                  </div>

                  {isAnchor && (
                    <div className="mt-auto pt-6">
                      <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-[#101827] p-4 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] sm:p-5">
                        <div className="pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full border border-indigo-300/20 shadow-[0_0_0_24px_rgba(129,140,248,0.06),0_0_0_48px_rgba(129,140,248,0.04)]" />
                        <div className="relative space-y-4">
                          <p className="text-[10px] font-mono font-semibold uppercase tracking-[0.18em] text-indigo-200">
                            {pl ? 'Wspólny punkt odniesienia' : 'The shared home record'}
                          </p>
                          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-center">
                            <span className="rounded-xl border border-white/10 bg-white/[0.06] px-2 py-3 text-[11px] font-semibold text-slate-200">relok8.online</span>
                            <span className="h-px w-5 bg-gradient-to-r from-indigo-300/40 to-indigo-200" aria-hidden="true" />
                            <span className="rounded-xl border border-indigo-200/30 bg-indigo-400/15 px-2 py-3 text-[11px] font-semibold text-white">Property DNA</span>
                          </div>
                          <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
                            <span>{pl ? 'znalezienie' : 'discovery'}</span>
                            <span className="h-px flex-1 border-t border-dashed border-slate-600" aria-hidden="true" />
                            <span>relok8.io</span>
                            <span className="h-px flex-1 border-t border-dashed border-slate-600" aria-hidden="true" />
                            <span>relok8.tech</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-xs font-semibold text-indigo-700 transition-colors group-hover:text-indigo-950">
                    {pl ? 'Poznaj architekturę' : 'Explore architecture'}
                    <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </a>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
