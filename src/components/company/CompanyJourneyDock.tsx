import React from 'react';
import { ArrowRight, Home, Layers, MessagesSquare, Search } from 'lucide-react';
import { companyPath, domainPath } from '../../utils/domains';
import { navigateTo } from '../../utils/router';

export function CompanyJourneyDock({ locale }: { locale: 'en' | 'pl' }) {
  const pl = locale === 'pl';
  const stages = [
    {
      icon: Search,
      title: pl ? 'Znajdź' : 'Discover',
      domain: 'relok8.online',
      detail: pl ? 'Szukaj ofert i porównuj szczegóły.' : 'Find a place and compare the details.',
      href: domainPath('online', pl ? 'pl' : 'en'),
    },
    {
      icon: MessagesSquare,
      title: pl ? 'Uzgodnij' : 'Coordinate',
      domain: 'relok8.online',
      detail: pl ? 'Rozmawiaj i śledź kolejne kroki.' : 'Talk, agree, and follow the handover.',
      href: pl ? '/pl/how-it-works' : '/how-it-works',
    },
    {
      icon: Home,
      title: pl ? 'Prowadź najem' : 'Operate',
      domain: 'relok8.io',
      detail: pl ? 'Zarządzaj lokalem i sprawami najmu.' : 'Manage the home and tenancy records.',
      href: domainPath('io', pl ? 'pl' : 'en'),
    },
    {
      icon: Layers,
      title: pl ? 'Zachowaj historię' : 'Carry history',
      domain: 'relok8.tech',
      detail: pl ? 'Poznaj trwałą pamięć Property DNA.' : 'See how Property DNA carries forward.',
      href: companyPath('/platform/property-dna', pl ? 'pl' : 'en'),
    },
  ];

  return (
    <nav
      aria-label={pl ? 'Model biznesowy Relok8' : 'Relok8 business model journey'}
      className="mx-auto max-w-4xl rounded-[28px] border border-slate-200/80 bg-white/90 p-2 shadow-[0_18px_45px_-36px_rgba(15,23,42,0.5)] backdrop-blur-xl"
    >
      <ol className="grid grid-cols-4 items-stretch">
        {stages.map((stage, index) => {
          const Icon = stage.icon;
          return (
            <li key={stage.title} className="relative min-w-0">
              <a
                href={stage.href}
                aria-label={`${stage.title} · ${stage.domain}. ${stage.detail}`}
                title={stage.detail}
                onClick={(event) => {
                  if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
                    event.preventDefault();
                    navigateTo(stage.href);
                  }
                }}
                className="group relative flex h-full min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-[20px] px-1.5 py-2 text-center transition-colors hover:bg-indigo-50/80 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-indigo-600 sm:min-h-[82px] sm:gap-2 sm:px-3 motion-reduce:transition-none"
              >
                <span className="grid h-8 w-8 place-items-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-[0_3px_8px_-6px_rgba(15,23,42,0.6)] transition duration-200 group-hover:-translate-y-0.5 group-hover:scale-110 group-hover:border-indigo-200 group-hover:text-indigo-700 group-focus-visible:scale-110 motion-reduce:transform-none motion-reduce:transition-none sm:h-9 sm:w-9">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="block w-full truncate text-[10px] font-semibold text-slate-800 sm:text-xs">{stage.title}</span>
                <span className="hidden font-mono text-[9px] text-slate-400 sm:block">{stage.domain}</span>
                <span className="pointer-events-none absolute bottom-[calc(100%+8px)] left-1/2 z-10 hidden w-max max-w-56 -translate-x-1/2 rounded-xl border border-slate-200 bg-slate-950 px-3 py-2 text-left text-[11px] leading-4 text-white opacity-0 shadow-xl transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 md:block motion-reduce:transition-none">
                  {stage.detail}
                </span>
              </a>
              {index < stages.length - 1 && (
                <ArrowRight className="pointer-events-none absolute right-[-7px] top-1/2 z-[1] h-3.5 w-3.5 -translate-y-1/2 text-indigo-300" aria-hidden="true" />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
