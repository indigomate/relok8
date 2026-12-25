import React, { lazy, Suspense, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import { ArrowUpRight, Check, FileText, Home, KeyRound, Landmark, ShieldCheck } from 'lucide-react';
import { PLATFORM_MODULES, type PlatformModuleMeta } from '../../data/companyContent';
import { companyPath } from '../../utils/domains';
import {
  CorporateReadiness,
  CorporateSection,
  followCorporateLink,
  tr,
  type CompanyLocale,
} from './CompanyPageSystem';
import './platform-cards.css';

// The cards still work if the optional animation bundle is unavailable.
const PlatformCardMotion = lazy(() => import('./PlatformCardMotion').catch(() => ({ default: () => null })));

type Product = PlatformModuleMeta['id'];

const descriptions = {
  'property-dna': {
    en: 'One record for the address, layout and verified details of a home, even when tenants change.',
    pl: 'Adres, układ i potwierdzone informacje o mieszkaniu pozostają w jednym miejscu także po zmianie najemcy.',
  },
  'tenant-os': {
    en: 'Organise your lease and receipts, even before your landlord joins.',
    pl: 'Przechowuj umowę i rachunki, nawet zanim dołączy właściciel.',
  },
  'landlord-os': {
    en: 'Review listings and decide who takes over the lease.',
    pl: 'Sprawdzaj ogłoszenia i decyduj, kto przejmie najem.',
  },
  onlo: {
    en: 'Ask about a home or draft a reply in English or Polish.',
    pl: 'Zapytaj o mieszkanie lub przygotuj odpowiedź po polsku lub angielsku.',
  },
  payments: {
    en: 'Rent, deposits and handover fees. Online payments are not yet enabled.',
    pl: 'Czynsz, kaucja i opłaty za przejęcie najmu. Płatności online są w planach.',
  },
} satisfies Record<Product, Record<CompanyLocale, string>>;

function Preview({ product, locale }: { product: Product; locale: CompanyLocale }) {
  const t = (en: string, pl: string) => tr(locale, en, pl);
  switch (product) {
    case 'property-dna':
      return (
        <>
          <img
            src="/images/listing_wroclaw_nordic_1790621466153.jpg"
            width="1200"
            height="896"
            alt=""
            loading="lazy"
          />
          <div className="r8-property-pin" data-item>
            <Home size={17} />
            {t('Living room', 'Salon')}
          </div>
        </>
      );
    case 'tenant-os':
      return (
        <div className="r8-lease" data-item>
          <div>
            <FileText size={17} />
            {t('Lease agreement', 'Umowa najmu')}
          </div>
          <i />
          <i />
          <i />
          <svg viewBox="0 0 84 23" width="84" height="23" fill="none">
            <path
              d="M2 19Q28 9 25 3C22-2 2 34 29 15Q42 2 40 7T34 19L49 10Q41 21 51 15T57 13Q57 16 81 10"
              pathLength="1"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
          </svg>
        </div>
      );
    case 'landlord-os':
      return (
        <div className="r8-approval">
          <span data-item>
            <KeyRound size={17} />
            {t('Handover request', 'Przejęcie najmu')}
          </span>
          <i />
          <span data-item>
            <Check size={16} />
            {t('Approved', 'Zatwierdzono')}
          </span>
        </div>
      );
    case 'onlo':
      return (
        <div className="r8-translation">
          <div data-item>
            <b>PL</b>Czy jest winda?
          </div>
          <div data-item>
            <b>EN</b>Is there a lift?
          </div>
        </div>
      );
    case 'payments':
      return (
        <div className="r8-ledger">
          <div data-item>
            <Landmark size={17} />
            {t('Rent', 'Czynsz')}
            <b>2 400 PLN</b>
          </div>
          <div data-item>
            <ShieldCheck size={17} />
            {t('Deposit', 'Kaucja')}
            <b>2 400 PLN</b>
          </div>
        </div>
      );
  }
}

export function PlatformCards({ locale }: { locale: CompanyLocale }) {
  const grid = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const t = (en: string, pl: string) => tr(locale, en, pl);
  return (
    <CorporateSection
      id="platform-products"
      className="r8-product-section"
      title={t('Inside the platform', 'Jak działa platforma')}
      eyebrow={t('Concept preview', 'Model koncepcyjny')}
    >
      <div className="r8-platform-bento" ref={grid}>
        {PLATFORM_MODULES.map((mod) => {
          const href = companyPath(mod.subpath, locale);
          return (
            <a
              key={mod.id}
              href={href}
              onClick={(event) => followCorporateLink(event, href)}
              className="r8-platform-tile"
              data-product={mod.id}
            >
              <div className="r8-tile-heading">
                <CorporateReadiness status={mod.status} locale={locale} />
                <h3>{t(mod.nameEn, mod.namePl)}</h3>
                <span className="r8-tile-arrow">
                  <ArrowUpRight size={19} strokeWidth={1.7} aria-hidden="true" />
                </span>
                <p>{descriptions[mod.id][locale]}</p>
              </div>
              <div className="r8-tile-art" aria-hidden="true">
                <Preview locale={locale} product={mod.id} />
              </div>
            </a>
          );
        })}
      </div>
      {!reduceMotion && (
        <Suspense fallback={null}>
          <PlatformCardMotion grid={grid} />
        </Suspense>
      )}
    </CorporateSection>
  );
}
