import React from 'react';
import { ArrowRight, Brain, FileCheck2, Home, Search, ShieldCheck } from 'lucide-react';
import { ProductSurfacePreview, ReadinessBadge } from './CompanyVisuals';
import { RentalLifecycleRail } from '../RentalLifecycleRail';
import { companyPath, resolveDomainFromHost } from '../../utils/domains';
import { navigateTo } from '../../utils/router';
import { CompanyReveal } from './CompanyReveal';
import { PropertyDnaFlow } from './PropertyDnaFlow';
import AgentRelay from './AgentRelay';

export function CompanyBodyShowcase({ locale }: { locale: 'en' | 'pl' }) {
  const pl = locale === 'pl';
  const link = (path: Parameters<typeof companyPath>[0]) => companyPath(path, locale);
  const marketplace = (resolveDomainFromHost(typeof window === 'undefined' ? '' : window.location.hostname) === 'tech' ? 'https://relok8.online' : '') + (pl ? '/pl' : '/');
  const go = (path: string) => (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (path.startsWith('https://') || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigateTo(path);
  };

  return (
    <div className="company-body-showcase">
      <section className="company-journey-section" aria-labelledby="company-journey-title">
        <div className="company-body-container">
          <div className="company-section-heading company-journey-heading">
            <div>
              <p className="company-eyebrow">{pl ? 'Jeden połączony proces' : 'One connected journey'}</p>
              <h2 id="company-journey-title">
                {pl ? 'Od znalezienia domu do historii, która zostaje.' : 'From finding a home to history that stays.'}
              </h2>
            </div>
            <p>{pl
              ? 'Każdy krok ma swoje miejsce. Informacje przechodzą dalej, a prywatność najemcy pozostaje odseparowana.'
              : 'Each step has a clear place. Useful context moves forward while every tenancy keeps its own privacy boundary.'}</p>
          </div>
          <CompanyReveal className="company-journey-rail"><RentalLifecycleRail locale={locale} /></CompanyReveal>
        </div>
      </section>

      <section className="company-product-story company-product-story-indigo" aria-labelledby="company-marketplace-title">
        <div className="company-body-container company-product-story-grid">
          <div className="company-product-copy">
            <p className="company-eyebrow">{pl ? 'Odkrywanie' : 'Discover'}</p>
            <div className="company-story-status"><ReadinessBadge status="available" locale={locale} /><span>relok8.online</span></div>
            <h2 id="company-marketplace-title">{pl ? 'Zacznij od miejsca, które pasuje.' : 'Start with a place that fits.'}</h2>
            <p>{pl
              ? 'Przeglądaj pokoje i mieszkania, porównuj najważniejsze szczegóły i przejdź do kolejnego kroku z kontekstem.'
              : 'Explore rooms and apartments, compare the details that matter, and move into the next step with context.'}</p>
            <a href={marketplace} onClick={go(marketplace)} className="company-story-link">
              {pl ? 'Odkryj marketplace' : 'Explore the marketplace'}<ArrowRight aria-hidden="true" />
            </a>
          </div>
          <div className="company-story-visual company-marketplace-visual" aria-label={pl ? 'Podgląd przepływu wyszukiwania i przejęcia najmu' : 'Preview of the home search and handover flow'}>
            <div className="company-window-bar"><span /><span /><span /><b>relok8.online</b><span className="company-live-tag">{pl ? 'Odkrywanie' : 'Discovery'}</span></div>
            <div className="company-marketplace-map">
              <div className="company-map-top"><span><Search aria-hidden="true" /> {pl ? 'Lublin, Polska' : 'Lublin, Poland'}</span><span>{pl ? 'Filtry' : 'Filters'}</span></div>
              <div className="company-listing-preview">
                <div className="company-listing-photo">
                  <img src="/images/listing_warsaw_mokotow_1790621438299.jpg" alt={pl ? 'Jasny salon w mieszkaniu w Warszawie' : 'Bright living room in a Warsaw apartment'} />
                  <span>{pl ? 'Pokój · Śródmieście' : 'Room · City centre'}</span>
                </div>
                <div><small>{pl ? 'Dostępny od' : 'Available from'}</small><strong>01 Sep</strong></div>
                <div><small>{pl ? 'Miesięcznie' : 'Monthly total'}</small><strong>2 450 zł</strong></div>
                <a className="r8-marketplace-preview-link" href={marketplace} onClick={go(marketplace)}>{pl ? 'Przeglądaj oferty' : 'Browse listings'} <ArrowRight aria-hidden="true" /></a>
              </div>
              <div className="company-map-caption"><span className="company-map-dot" />{pl ? 'Szczegóły oferty i następny krok w jednym miejscu' : 'Listing details and next step, in one place'}</div>
            </div>
          </div>
        </div>
      </section>

      <section className="company-product-story company-product-story-white" aria-labelledby="company-tenancy-title">
        <div className="company-body-container company-product-story-grid company-product-story-reverse">
          <div className="company-story-visual company-preview-frame"><ProductSurfacePreview variant="tenant-os" locale={locale} /></div>
          <div className="company-product-copy">
            <p className="company-eyebrow">{pl ? 'Codzienne życie' : 'Everyday living'}</p>
            <div className="company-story-status"><ReadinessBadge status="partial" locale={locale} /><span>relok8.io</span></div>
            <h2 id="company-tenancy-title">{pl ? 'Mniej szukania. Jaśniejszy najem.' : 'Less searching. A clearer tenancy.'}</h2>
            <p>{pl
              ? 'W jednym widoku połącz informacje o lokalu, dokumenty najmu, zgłoszenia i kolejne działania. Dostęp jest dostosowany do roli.'
              : 'Bring home details, tenancy documents, maintenance, and next steps into one workspace with access shaped around each role.'}</p>
            <div className="company-feature-list">
              <span><FileCheck2 aria-hidden="true" />{pl ? 'Dokumenty przypisane do najmu' : 'Documents scoped to the tenancy'}</span>
              <span><ShieldCheck aria-hidden="true" />{pl ? 'Dostęp dopasowany do roli' : 'Role-based access'}</span>
              <span><Home aria-hidden="true" />{pl ? 'Sprawy lokalu w jednym miejscu' : 'Home issues in one place'}</span>
            </div>
            <a href={link('/platform/tenant-os')} onClick={go(link('/platform/tenant-os'))} className="company-story-link">
              {pl ? 'Poznaj Tenant OS' : 'Explore Tenant OS'}<ArrowRight aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      <section className="company-product-story company-product-story-night" aria-labelledby="company-memory-title">
        <div className="company-body-container company-memory-layout">
          <div className="company-product-copy">
            <p className="company-eyebrow">{pl ? 'Ciągłość nieruchomości' : 'Property continuity'}</p>
            <div className="company-story-status"><ReadinessBadge status="partial" locale={locale} /><span>Property DNA</span></div>
            <h2 id="company-memory-title">{pl ? 'Historia domu zostaje. Prywatność najemcy nie znika.' : 'The home’s history carries forward. Tenant privacy stays protected.'}</h2>
            <p>{pl
              ? 'Trwałe informacje o lokalu są oddzielone od dokumentów, wiadomości i rozliczeń konkretnego najmu.'
              : 'Persistent home details stay separate from the documents, conversations, and records of each tenancy.'}</p>
            <a href={link('/platform/property-dna')} onClick={go(link('/platform/property-dna'))} className="company-story-link company-story-link-light">
              {pl ? 'Zobacz Property DNA' : 'Explore Property DNA'}<ArrowRight aria-hidden="true" />
            </a>
          </div>
          <PropertyDnaFlow locale={locale} />
        </div>
      </section>

      <section className="company-capabilities-section" aria-labelledby="company-capabilities-title">
        <div className="company-body-container">
          <div className="company-section-heading company-capabilities-heading">
            <div>
              <p className="company-eyebrow">{pl ? 'Zaprojektowane dla każdego etapu' : 'Built around each stage'}</p>
              <h2 id="company-capabilities-title">{pl ? 'Jedna historia domu. Właściwe narzędzia dla każdej osoby.' : 'One home story. The right tools for each person.'}</h2>
            </div>
            <a href={link('/platform')} onClick={go(link('/platform'))} className="company-story-link">
              {pl ? 'Zobacz platformę' : 'View the platform'}<ArrowRight aria-hidden="true" />
            </a>
          </div>
          <div className="company-capability-grid">
            <article className="company-capability-card company-capability-primary">
              <span><Search aria-hidden="true"/></span><small>relok8.online</small>
              <h3>{pl ? 'Znajdź i porównaj' : 'Find and compare'}</h3>
              <p>{pl ? 'Oferty mieszkań z informacjami potrzebnymi do podjęcia kolejnego kroku.' : 'Home listings with the details people need to decide what comes next.'}</p>
              <img className="r8-capability-photo" src="/images/home-hero-katowice.webp" alt={pl ? 'Jasny salon mieszkania' : 'Bright apartment living room'} loading="lazy" width={1600} height={1068} />
              <a href={marketplace} onClick={go(marketplace)}>{pl ? 'Otwórz marketplace' : 'Open marketplace'}<ArrowRight aria-hidden="true"/></a>
            </article>
            <article className="company-capability-card">
              <span><Home aria-hidden="true"/></span><small>relok8.io</small>
              <h3>{pl ? 'Prowadź najem' : 'Manage a tenancy'}</h3>
              <p>{pl ? 'Dokumenty, zgłoszenia i decyzje z jasnymi rolami.' : 'Documents, issues, and decisions with clear roles.'}</p>
              <div className="r8-capability-workspace"><span><FileCheck2 size={17} strokeWidth={1.6} aria-hidden="true" />{pl ? 'Dokumenty najmu' : 'Tenancy documents'}</span><span><Home size={17} strokeWidth={1.6} aria-hidden="true" />{pl ? 'Sprawy lokalu' : 'Home maintenance'}</span></div>
              <a href={link('/platform/tenant-os')} onClick={go(link('/platform/tenant-os'))}>{pl ? 'Tenant OS' : 'Tenant OS'}<ArrowRight aria-hidden="true"/></a>
            </article>
            <article className="company-capability-card">
              <span><Brain aria-hidden="true"/></span><small>Onlo AI</small>
              <h3>{pl ? 'Uzyskaj pomoc z kontekstem' : 'Get context-aware help'}</h3>
              <p>{pl ? 'Asystent odpowiada na podstawie dostępnych faktów i wskazuje, czego nie wie.' : 'Answers grounded in available facts, with clear limits when information is missing.'}</p>
              <div className="r8-onlo-relay"><AgentRelay locale={locale} showTasks={false} /></div>
              <a href={link('/platform/onlo')} onClick={go(link('/platform/onlo'))}>{pl ? 'Poznaj Onlo' : 'Explore Onlo'}<ArrowRight aria-hidden="true"/></a>
            </article>
          </div>
        </div>
      </section>

      <section className="company-faq-section" aria-labelledby="company-faq-title">
        <div className="company-body-container company-faq-layout">
          <div>
            <p className="company-eyebrow">{pl ? 'Dobrze wiedzieć' : 'Good to know'}</p>
            <h2 id="company-faq-title">{pl ? 'Jasne odpowiedzi. Bez drobnego druku.' : 'Clear answers. No guesswork.'}</h2>
          </div>
          <div className="company-faq-list">
            <details><summary>{pl ? 'Co jest dostępne dzisiaj?' : 'What is available today?'}</summary><p>{pl ? 'Marketplace Relok8 jest głównym punktem odkrywania ofert. Funkcje produktów na innych etapach są oznaczone swoim statusem.' : 'The Relok8 marketplace is the primary discovery experience. Capabilities in other parts of the platform are labeled with their current readiness.'}</p></details>
            <details><summary>{pl ? 'Czy kolejny najemca widzi moje dokumenty?' : 'Can the next tenant see my documents?'}</summary><p>{pl ? 'Nie. Dane prywatne są przypisane do konkretnego najmu i oddzielone od trwałych informacji o lokalu.' : 'No. Private tenancy data is scoped to the current tenancy and separated from persistent home details.'}</p></details>
            <details><summary>{pl ? 'Czy Relok8 przyjmuje płatności online?' : 'Does Relok8 process rent payments?'}</summary><p>{pl ? 'Nie. Relok8 Pay jest planowaną warstwą, a płatności online nie są obecnie włączone.' : 'Not currently. Relok8 Pay is planned, and online checkout is not enabled.'}</p></details>
          </div>
        </div>
      </section>
    </div>
  );
}
