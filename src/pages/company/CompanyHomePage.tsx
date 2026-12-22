import React from 'react';
import { ArrowRight, CheckCircle2, ChevronDown, LockKeyhole } from 'lucide-react';
import { companyPath } from '../../utils/domains';
import { navigateTo } from '../../utils/router';
import AgentRelay from '../../components/company/AgentRelay';
import { CompanyBodyShowcase } from '../../components/company/CompanyBodyShowcase';

interface PageProps {
  locale: 'en' | 'pl';
}

export const CompanyHomePage: React.FC<PageProps> = ({ locale }) => {
  const pl = locale === 'pl';
  const marketplaceUrl = locale === 'pl' ? '/pl' : '/';

  return (
    <div className="text-left bg-white text-slate-950 font-sans antialiased">
      {/* The handover ledger is the page's signature visual: one home, every next step. */}
      <section className="company-home-hero relative min-h-[85vh] lg:min-h-[90vh] bg-[#111827] text-white flex flex-col justify-between px-6 sm:px-12 lg:px-20 py-20 overflow-hidden">
        <div className="company-home-inner relative z-10 max-w-7xl mx-auto w-full my-auto py-12 sm:py-20">
          <div className="company-hero-copy">
            <p className="company-hero-kicker">{pl ? 'RELOK8 / CIĄGŁOŚĆ NIERUCHOMOŚCI' : 'RELOK8 / PROPERTY CONTINUITY'}</p>
            <h1>
              {pl ? 'Ułatwiamy kolejny krok.' : 'Make the next move'}
              {!pl && <><br /><span>clearer.</span></>}
            </h1>
            <p className="company-hero-lede">
              {pl
                ? 'Łączymy ludzi, fakty i kolejne działania wokół mieszkania — od wyszukania lokalu po przekazanie kluczy.'
                : 'Relok8 keeps the people, facts, and next steps around a home in one place—from the first search to the key handover.'}
            </p>
          </div>

          <div className="company-hero-actions">
            <a
              href={marketplaceUrl}
              onClick={(e) => {
                e.preventDefault();
                navigateTo(marketplaceUrl);
              }}
              className="company-hero-primary"
            >
              <span>{pl ? 'Znajdź mieszkanie' : 'Explore homes'}</span>
              <ArrowRight className="w-4 h-4" />
            </a>

            <a
              href={companyPath('/platform', locale)}
              onClick={(e) => {
                e.preventDefault();
                navigateTo(companyPath('/platform', locale));
              }}
              className="company-hero-secondary"
            >
              <span>{pl ? 'Zobacz system' : 'See the system'}</span>
            </a>
          </div>

          <div className="company-hero-proof" aria-label={pl ? 'Najważniejsze cechy Relok8' : 'Relok8 product principles'}>
            <span><CheckCircle2 aria-hidden="true" /> {pl ? 'Zatwierdzone przekazania' : 'Recorded handovers'}</span>
            <span><LockKeyhole aria-hidden="true" /> {pl ? 'Prywatne dane najmu' : 'Private tenancy data'}</span>
          </div>
        </div>

        <div className="company-hero-stage" aria-label={pl ? 'Karta przekazania nieruchomości' : 'Property handover record'}>
          <div className="company-ledger">
            <div className="company-ledger-head">
              <div>
                <span className="company-ledger-label">{pl ? 'KARTA NIERUCHOMOŚCI / 01' : 'PROPERTY RECORD / 01'}</span>
                <strong>{pl ? 'Prywatny pokój w Lublinie' : 'Private room in Lublin'}</strong>
              </div>
              <span className="company-ledger-status"><i aria-hidden="true" /> {pl ? 'gotowe do przekazania' : 'handover-ready'}</span>
            </div>
            <ol className="company-ledger-steps">
              <li className="is-complete"><span>01</span><div><strong>{pl ? 'Znajdź' : 'Find'}</strong><small>{pl ? 'Dopasowanie do potrzeb' : 'Match the move'}</small></div><CheckCircle2 aria-hidden="true" /></li>
              <li className="is-active"><span>02</span><div><strong>{pl ? 'Uzgodnij' : 'Coordinate'}</strong><small>{pl ? 'Jasne decyzje i zgody' : 'Decisions in one place'}</small></div><span className="company-ledger-live">{pl ? 'teraz' : 'now'}</span></li>
              <li><span>03</span><div><strong>{pl ? 'Przekaż' : 'Hand over'}</strong><small>{pl ? 'Historia zostaje przy lokalu' : 'History stays with the home'}</small></div><span className="company-ledger-future">{pl ? 'następnie' : 'next'}</span></li>
            </ol>
            <div className="company-ledger-foot"><span>{pl ? 'Jedno źródło prawdy dla kolejnego najemcy.' : 'One clear source of truth for the next tenant.'}</span><b>relok8</b></div>
          </div>
          <div className="company-relay-label"><span>{pl ? 'Onlo porządkuje następny krok' : 'Onlo keeps the next step moving'}</span><span>{pl ? 'wybierz warstwę' : 'choose a layer'}</span></div>
          <div className="company-agent-stage">
            <AgentRelay locale={locale} />
          </div>
        </div>

        <div className="relative z-10 max-w-7xl mx-auto w-full flex justify-center pb-2">
          <button
            type="button"
            onClick={() => {
              window.scrollTo({ top: window.innerHeight * 0.85, behavior: 'smooth' });
            }}
            aria-label={pl ? 'Przewiń w dół' : 'Scroll down'}
            className="w-10 h-10 rounded-full border border-slate-700 bg-slate-900/60 text-slate-400 hover:text-white hover:border-slate-500 flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronDown className="w-5 h-5 animate-bounce" />
          </button>
        </div>
      </section>

      <CompanyBodyShowcase locale={locale} />
    </div>
  );
};
