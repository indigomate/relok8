import React from 'react';
import { ArrowRight, CheckCircle2, ChevronDown, LockKeyhole } from 'lucide-react';
import { companyPath, resolveDomainFromHost } from '../../utils/domains';
import { navigateTo } from '../../utils/router';
import { PropertyExperience } from '../../components/company/PropertyExperience';
import { CompanyReveal } from '../../components/company/CompanyReveal';
import '../../components/company/company-motion.css';
import { CompanyBodyShowcase } from '../../components/company/CompanyBodyShowcase';

interface PageProps {
  locale: 'en' | 'pl';
}

export const CompanyHomePage: React.FC<PageProps> = ({ locale }) => {
  const pl = locale === 'pl';
  const localMarketplacePath = locale === 'pl' ? '/pl' : '/';
  const marketplaceUrl = resolveDomainFromHost(typeof window === 'undefined' ? '' : window.location.hostname) === 'tech' ? 'https://relok8.online' + localMarketplacePath : localMarketplacePath;

  return (
    <div className="text-left bg-white text-slate-950 font-sans antialiased">
      {/* The physical home and its persistent digital identity are the signature visual. */}
      <section className="company-home-hero r8-experience-hero relative min-h-[85vh] lg:min-h-[90vh] bg-[#111827] text-white flex flex-col justify-between px-6 sm:px-12 lg:px-20 py-20 overflow-hidden">
        <div className="company-home-inner relative z-10 max-w-7xl mx-auto w-full my-auto py-12 sm:py-20">
          <CompanyReveal className="company-hero-copy">
            <p className="company-hero-kicker">{pl ? 'Infrastruktura najmu' : 'Rental infrastructure'}</p>
            <h1>
              {pl ? 'Jeden dom.' : 'One home.'}<br /><span>{pl ? 'Ciągła historia.' : 'A continuous story.'}</span>
            </h1>
            <p className="company-hero-lede">
              {pl
                ? 'Relok8 łączy wyszukiwanie mieszkań, obsługę najmu i historię nieruchomości w jednym trwałym cyfrowym rekordzie.'
                : 'Relok8 connects rental discovery, tenancy operations and property history around one persistent digital identity.'}
            </p>
          </CompanyReveal>

          <div className="company-hero-actions">
            <a href={companyPath('/platform', locale)} onClick={(event) => {
              if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              navigateTo(companyPath('/platform', locale));
            }} className="company-hero-primary">
              <span>{pl ? 'Poznaj platformę' : 'Explore the platform'}</span>
              <span className="r8-cta-icon"><ArrowRight className="w-4 h-4" aria-hidden="true" /></span>
            </a>
            <a href={marketplaceUrl} onClick={(event) => {
              if (marketplaceUrl.startsWith('https://') || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
              event.preventDefault();
              navigateTo(marketplaceUrl);
            }} className="company-hero-secondary">{pl ? 'Znajdź mieszkanie' : 'Find a home'}</a>
          </div>

          <div className="company-hero-proof" aria-label={pl ? 'Najważniejsze cechy Relok8' : 'Relok8 product principles'}>
            <span><CheckCircle2 aria-hidden="true" /> {pl ? 'Zatwierdzone przekazania' : 'Recorded handovers'}</span>
            <span><LockKeyhole aria-hidden="true" /> {pl ? 'Prywatne dane najmu' : 'Private tenancy data'}</span>
          </div>
        </div>

        <div className="company-hero-stage">
          <PropertyExperience locale={locale} />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto w-full flex justify-center pb-2">
          <button
            type="button"
            onClick={() => {
              document.getElementById('company-journey-title')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
            }}
            aria-label={pl ? 'Przewiń w dół' : 'Scroll down'}
            className="w-10 h-10 rounded-full border border-slate-700 bg-slate-900/60 text-slate-400 hover:text-white hover:border-slate-500 flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronDown className="w-5 h-5" />
          </button>
        </div>
      </section>

      <CompanyBodyShowcase locale={locale} />
    </div>
  );
};
