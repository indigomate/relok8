import { ArrowRight, Home, Layers, MessagesSquare, Search } from 'lucide-react';
import { companyPath, domainPath, marketplaceHomeUrl } from '../utils/domains';
import { navigateTo } from '../utils/router';
import type { SupportedLocale } from '../utils/formatters';

type LifecycleStage = 'discover' | 'coordinate' | 'operate' | 'preserve';
const stageIcons = [Search, MessagesSquare, Home, Layers] as const;

export function RentalLifecycleRail({ locale = 'en', activeStage }: { locale?: SupportedLocale; activeStage?: LifecycleStage }) {
  const pl = locale === 'pl';
  const stages = [
    { id: 'discover' as const, domain: 'relok8.online', title: pl ? 'Znajdź i zapisz' : 'Find & save', description: pl ? 'Szukaj mieszkań i porównuj szczegóły.' : 'Search homes and compare the details.', href: marketplaceHomeUrl(pl ? 'pl' : 'en') },
    { id: 'coordinate' as const, domain: 'relok8.online', title: pl ? 'Ustal i przekaż' : 'Agree & hand over', description: pl ? 'Rozmawiaj i śledź kolejne kroki.' : 'Message and follow the next steps.', href: pl ? '/pl/how-it-works' : '/how-it-works' },
    { id: 'operate' as const, domain: 'relok8.io', title: pl ? 'Prowadź najem' : 'Manage the tenancy', description: pl ? 'Po znalezieniu mieszkania przejdź do swojego systemu najmu.' : 'After placement, continue in your Relok8 OS workspace.', href: domainPath('io', pl ? 'pl' : 'en') },
    { id: 'preserve' as const, domain: 'relok8.tech', title: pl ? 'Zachowaj historię' : 'Carry home history', description: pl ? 'Trwała historia nieruchomości dzięki Property DNA.' : 'Property DNA carries property history forward.', href: companyPath('/platform/property-dna', pl ? 'pl' : 'en') },
  ];

  return (
    <nav aria-label={pl ? 'Cykl najmu Relok8' : 'Relok8 rental journey'} className="r8-lifecycle-rail">
      {stages.map((stage, index) => {
        const Icon = stageIcons[index];
        const active = stage.id === activeStage;
        return (
          <a key={stage.id} href={stage.href} aria-current={active ? 'step' : undefined}
            onClick={(event) => {
              if (!stage.href.startsWith('/')) return;
              if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
                event.preventDefault();
                navigateTo(stage.href);
              }
            }} className={`r8-lifecycle-step${active ? ' is-active' : ''}`}>
            <span className="r8-lifecycle-icon"><Icon size={17} aria-hidden="true" /></span>
            <span className="r8-lifecycle-copy">
              <span className="r8-lifecycle-domain">{stage.domain}</span>
              <span className="r8-lifecycle-title">{stage.title}</span>
              <span className="r8-lifecycle-description">{stage.description}</span>
            </span>
            {index < stages.length - 1 && <ArrowRight className="r8-lifecycle-arrow" size={15} aria-hidden="true" />}
          </a>
        );
      })}
    </nav>
  );
}
