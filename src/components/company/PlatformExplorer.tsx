import React, { useId, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { PLATFORM_MODULES, type PlatformModuleMeta } from '../../data/companyContent';
import { companyPath } from '../../utils/domains';
import { CorporateHero, CorporateLink, CorporateReadiness, tr, type CompanyLocale } from './CompanyPageSystem';
import './platform-explorer.css';

type Layer = PlatformModuleMeta['id'];
const explanations = {
  'property-dna': {
    en: 'The floor plan and property records stay with the home. Each tenant’s personal history stays private.',
    pl: 'Plan i dokumentacja zostają z mieszkaniem. Dane najemców pozostają prywatne.',
  },
  'tenant-os': {
    en: 'Tenants can store a lease, report repairs and prepare for a handover in one place.',
    pl: 'Najemcy mogą przechowywać umowę, zgłaszać usterki i przygotować się do przekazania mieszkania.',
  },
  'landlord-os': {
    en: 'Landlords can review a listing, check applications and approve the next tenant.',
    pl: 'Właściciele mogą sprawdzić ogłoszenie, przejrzeć zgłoszenia i zatwierdzić kolejnego najemcę.',
  },
  onlo: {
    en: 'Onlo helps both sides understand listing details and draft replies in English or Polish.',
    pl: 'Onlo wyjaśnia szczegóły oferty i pomaga obu stronom napisać odpowiedź po polsku lub angielsku.',
  },
  payments: {
    en: 'Relok8 Pay will bring rent, deposits and handover fees into one place. Payments are not yet live.',
    pl: 'Planujemy obsługę czynszu, kaucji i opłat za przejęcie najmu. Płatności są jeszcze niedostępne.',
  },
} satisfies Record<Layer, { en: string; pl: string }>;

export function PlatformExplorer({ locale }: { locale: CompanyLocale }) {
  const [selected, setSelected] = useState(0);
  const t = (en: string, pl: string) => tr(locale, en, pl);
  const current = PLATFORM_MODULES[selected];
  const detailId = useId();

  function navigate(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    const count = PLATFORM_MODULES.length;
    const target = {
      ArrowUp: (index + count - 1) % count,
      ArrowDown: (index + 1) % count,
      Home: 0,
      End: count - 1,
    }[event.key];
    if (typeof target !== 'number' || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    event.currentTarget.parentElement?.querySelectorAll('button')[target].focus();
    setSelected(target);
  }

  return (
    <CorporateHero
      route="company-platform"
      locale={locale}
      kicker={t('The Relok8 platform', 'Platforma Relok8')}
      title={t('One home.', 'Jeden dom.')}
      highlight={t('Five connected parts.', 'Pięć połączonych części.')}
      visual={
        <div className="r8-stack" data-demo-frame role="group" aria-label={t('Select a platform part', 'Wybierz część platformy')}>
          <div className="r8-stack-photo">
            <img src="/images/home-hero-katowice.webp" alt={t('Illustrative apartment interior', 'Przykładowe wnętrze mieszkania')} width={1600} height={1068} />
            <span>{t('Concept preview', 'Model koncepcyjny')}</span>
          </div>
          <div className="r8-stack-menu">
            {PLATFORM_MODULES.map((item, index) => (
              <button
                key={item.id}
                type="button"
                className="r8-layer"
                data-layer={item.id}
                aria-pressed={selected === index}
                aria-controls={detailId}
                onClick={() => setSelected(index)}
                onKeyDown={(event) => navigate(event, index)}
              >
                <span className="r8-layer-index">{String(index + 1).padStart(2, '0')}</span>
                <span>{t(item.nameEn, item.namePl)}</span>
                <ArrowUpRight className="r8-layer-arrow" size={17} strokeWidth={1.8} aria-hidden="true" />
              </button>
            ))}
          </div>
          <p className="r8-stack-current">{t('Selected', 'Wybrano')}: <strong>{t(current.nameEn, current.namePl)}</strong></p>
        </div>
      }
    >
      <div className="r8-layer-detail" id={detailId}>
        <div className="r8-layer-panels" aria-live="polite" aria-atomic="true">
          {PLATFORM_MODULES.map((item, index) => (
            <div key={item.id} aria-hidden={index !== selected}>
              <div className="r8-layer-title"><strong>{t(item.nameEn, item.namePl)}</strong><CorporateReadiness locale={locale} status={item.status} /></div>
              <p>{explanations[item.id][locale]}</p>
            </div>
          ))}
        </div>
        <CorporateLink href={companyPath(current.subpath, locale)}>{t('Explore', 'Poznaj')} {t(current.nameEn, current.namePl)}</CorporateLink>
      </div>
    </CorporateHero>
  );
}
