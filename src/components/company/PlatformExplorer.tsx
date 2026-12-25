import React, { useId, useState } from 'react';
import { Building2, House, Layers, MessageSquare, Wallet } from 'lucide-react';
import { PLATFORM_MODULES, type PlatformModuleMeta } from '../../data/companyContent';
import { companyPath } from '../../utils/domains';
import { CorporateHero, CorporateLink, CorporateReadiness, tr, type CompanyLocale } from './CompanyPageSystem';
import { ApartmentModel } from './ApartmentModel';
import './platform-explorer.css';

type Layer = PlatformModuleMeta['id'];
const layers = {
  'property-dna': {
    icon: Layers,
    en: 'The floor plan and property records stay with the home. Each tenant’s personal history stays private.',
    pl: 'Plan i dokumentacja zostają z mieszkaniem. Dane najemców pozostają prywatne.',
  },
  'tenant-os': {
    icon: House,
    en: 'Tenants can store a lease, report repairs and prepare for a handover in one place.',
    pl: 'Najemcy mogą przechowywać umowę, zgłaszać usterki i przygotować się do przekazania mieszkania.',
  },
  'landlord-os': {
    icon: Building2,
    en: 'Landlords can review a listing, check applications and approve the next tenant.',
    pl: 'Właściciele mogą sprawdzić ogłoszenie, przejrzeć zgłoszenia i zatwierdzić kolejnego najemcę.',
  },
  onlo: {
    icon: MessageSquare,
    en: 'Onlo helps both sides understand listing details and draft replies in English or Polish.',
    pl: 'Onlo wyjaśnia szczegóły oferty i pomaga obu stronom napisać odpowiedź po polsku lub angielsku.',
  },
  payments: {
    icon: Wallet,
    en: 'Relok8 Pay will bring rent, deposits and handover fees into one place. Payments are not yet live.',
    pl: 'Planujemy obsługę czynszu, kaucji i opłat za przejęcie najmu. Płatności są jeszcze niedostępne.',
  },
} satisfies Record<Layer, { icon: typeof House; en: string; pl: string }>;

const surface = 'M15 -7 232 -115Q245 -121 258 -115L475 -7Q489 0 475 7L258 115Q245 121 232 115L15 7Q1 0 15 -7Z';
const edge =
  'M8 0Q8 4 15 7L232 115Q245 121 258 115L475 7Q482 4 482 0V10Q482 14 475 17L258 125Q245 131 232 125L15 17Q8 14 8 10Z';

// Each plate shares a coordinate system, so its leader follows the right corner
// while the browser can still reserve a full touch target for every label.
const GlassPlate = React.memo(function GlassPlate({ layer }: { layer: Layer }) {
  const id = useId();
  return (
    <svg className="r8-glass" viewBox="0 -160 540 320" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id + '-panel'} x1=".2" y1="0" x2=".8" y2="1">
          <stop stopColor="#7274e9" stopOpacity=".14" />
          <stop offset=".58" stopColor="#6467de" stopOpacity=".38" />
          <stop offset="1" stopColor="#a7b7ff" stopOpacity=".26" />
        </linearGradient>
        <linearGradient id={id + '-edge'}>
          <stop stopColor="#d7ddff" />
          <stop offset=".06" stopColor="#818aef" />
          <stop offset=".42" stopColor="#797cec" />
          <stop offset=".5" stopColor="#edeaff" />
          <stop offset=".54" stopColor="#9086ff" />
          <stop offset=".96" stopColor="#565cd1" />
          <stop offset="1" stopColor="#b0adff" />
        </linearGradient>
        <pattern id={id + '-grid'} patternUnits="userSpaceOnUse" width="56" height="28">
          <path d="M0 0 56 28M56 0 0 28" stroke="#babfff" strokeWidth=".7" opacity=".21" />
        </pattern>
      </defs>
      <g className="r8-plate">
        <path d={surface} fill="#131c3b" fillOpacity=".84" />
        <path d={surface} fill={`url(#${id}-panel)`} stroke="#a7afff" strokeWidth="1.25" />
        <path d={edge} fill={`url(#${id}-edge)`} fillOpacity=".55" stroke="#a6b0ff" strokeWidth=".8" />
        <path d={surface} className="r8-lit-surface" fill="#8270ff" stroke="#e5deff" strokeWidth="2" />
        <path d={edge} className="r8-lit-edge" fill={`url(#${id}-edge)`} stroke="#e4e6ff" />
        <path d={surface} fill={`url(#${id}-grid)`} />
        <g
          transform="translate(245 0) scale(.885) translate(-245 0)"
          fill="none"
          stroke="#cfd4ff"
          strokeWidth="1.2"
        >
          <path d={surface} strokeDasharray="4 5" opacity=".58" />
          <path d="M15 7 232 115Q245 121 258 115L475 7" opacity=".65" />
        </g>
        {layer === 'property-dna' ? (
          <ApartmentModel />
        ) : (
          <g transform="matrix(1 .5 -1 .5 245 -100)" stroke="#d3d9ff" strokeWidth="1.3" fill="none" opacity=".5">
            <path d="M8 8H192V192H8Z" />
            <path d="M24 142V174H81M117 178H174V140" />
            {[
              [24, 174],
              [81, 174],
              [117, 178],
              [174, 140],
            ].map(([x, y]) => (
              <circle key={x + '-' + y} cx={x} cy={y} r={3.5} fill="#f3f5ff" stroke="none" />
            ))}
          </g>
        )}
      </g>
      <g className="r8-leader" stroke="currentColor" fill="currentColor">
        <path d="M464 0H540" strokeWidth="1.4" />
        <path d="M540 0H464" className="r8-leader-trace" pathLength="1" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="464" r="10" fillOpacity=".2" strokeOpacity=".36" />
        <circle cx="464" r="4.5" />
      </g>
    </svg>
  );
});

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
      highlight={t('Five layers.', 'Pięć warstw.')}
      visual={
        <div
          className="r8-stack"
          data-demo-frame
          role="group"
          aria-label={t('Select a platform layer', 'Wybierz warstwę platformy')}
        >
          {PLATFORM_MODULES.map((item, index) => {
            const Icon = layers[item.id].icon;
            return (
              <button
                key={item.id}
                type="button"
                className="r8-layer"
                data-layer={item.id}
                aria-pressed={selected === index}
                aria-controls={detailId}
                style={{ zIndex: PLATFORM_MODULES.length - index, '--stack-index': index } as React.CSSProperties}
                onClick={() => setSelected(index)}
                onKeyDown={(event) => navigate(event, index)}
              >
                <span className="r8-plate-position">
                  <GlassPlate layer={item.id} />
                </span>
                <span className="r8-layer-label">
                  <Icon aria-hidden="true" size={19} strokeWidth={1.6} />
                  {t(item.nameEn, item.namePl)}
                </span>
              </button>
            );
          })}
        </div>
      }
    >
      <div className="r8-layer-detail" id={detailId}>
        <div className="r8-layer-panels" aria-live="polite" aria-atomic="true">
          {PLATFORM_MODULES.map((item, i) => (
            <div key={item.id} aria-hidden={i !== selected}>
              <div className="r8-layer-title">
                <strong>{t(item.nameEn, item.namePl)}</strong>
                <CorporateReadiness locale={locale} status={item.status} />
              </div>
              <p>{layers[item.id][locale]}</p>
            </div>
          ))}
        </div>
        <CorporateLink href={companyPath(current.subpath, locale)}>
          {t('Explore', 'Poznaj')} {t(current.nameEn, current.namePl)}
        </CorporateLink>
      </div>
    </CorporateHero>
  );
}
