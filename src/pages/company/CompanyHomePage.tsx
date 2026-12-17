import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Globe, ChevronDown } from 'lucide-react';
import { companyPath, domainPath } from '../../utils/domains';
import { navigateTo } from '../../utils/router';
import AgentRelay from '../../components/company/AgentRelay';
import { CompanyBodyShowcase } from '../../components/company/CompanyBodyShowcase';

interface PageProps {
  locale: 'en' | 'pl';
}

export const CompanyHomePage: React.FC<PageProps> = ({ locale }) => {
  const heroVideoRef = useRef<HTMLVideoElement>(null);
  const pl = locale === 'pl';
  const marketplaceUrl = locale === 'pl' ? '/pl' : '/';
  const osUrl = domainPath('io', locale);



  useEffect(() => {
    const video = heroVideoRef.current;
    if (!video) return;
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncPlayback = () => {
      if (motionPreference.matches) {
        video.pause();
        return;
      }
      void video.play().catch(() => undefined);
    };
    syncPlayback();
    motionPreference.addEventListener('change', syncPlayback);
    return () => motionPreference.removeEventListener('change', syncPlayback);
  }, []);

  return (
    <div className="text-left bg-white text-slate-950 font-sans antialiased">
      {/* 1. GRAFFIO-INSPIRED HERO SECTION (#111827 Midnight Navy, Oversized Sans-Serif Typography, Minimalist Confidence) */}
      <section className="company-home-hero relative min-h-[85vh] lg:min-h-[90vh] bg-[#111827] text-white flex flex-col justify-between px-6 sm:px-12 lg:px-20 py-20 overflow-hidden">
        <video
          ref={heroVideoRef}
          className="company-hero-background"
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
          poster="/images/home-hero-katowice.webp"
        >
          <source src="/media/relok8-tech-hero.mp4" type="video/mp4" />
        </video>

        {/* Central Oversized Typography Hero Content */}
        <div className="company-home-inner relative z-10 max-w-7xl mx-auto w-full my-auto py-12 sm:py-20 space-y-10">
          <div className="max-w-5xl space-y-6">
            <h1 className="font-[var(--font-display)] text-5xl sm:text-7xl lg:text-[5.5xl] xl:text-[6.25rem] font-black tracking-[-0.045em] text-white leading-[1.02]">
              {pl ? 'Mieszkanie ma pamięć.' : 'Homes have memory.'} <br />
              <span className="text-white">
                {pl ? 'Najem też jej potrzebuje.' : 'Renting needs it too.'}
              </span>
            </h1>

            <p className="text-lg sm:text-xl text-slate-300 max-w-2xl font-normal leading-relaxed">
              {pl
                ? 'Jedna połączona platforma do szukania lokalu, codziennego najmu i przekazania kluczy — z pamięcią nieruchomości, która zostaje na miejscu.'
                : 'One connected system for finding a place, managing a tenancy and handing over the keys—with property records that carry forward.'}
            </p>
          </div>

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <a
              href={companyPath('/platform', locale)}
              onClick={(e) => {
                e.preventDefault();
                navigateTo(companyPath('/platform', locale));
              }}
              className="inline-flex items-center gap-2 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white px-8 py-4 text-sm font-bold shadow-lg transition-transform active:scale-95"
            >
              <span>{pl ? 'Poznaj platformę' : 'Explore the platform'}</span>
              <ArrowRight className="w-4 h-4" />
            </a>

            <a
              href={marketplaceUrl}
              onClick={(e) => {
                e.preventDefault();
                navigateTo(marketplaceUrl);
              }}
              className="inline-flex items-center gap-2 rounded-full bg-slate-900 border border-slate-700 hover:bg-slate-800 text-white px-8 py-4 text-sm font-bold transition-transform active:scale-95"
            >
              <span>{pl ? 'Odkryj domy' : 'Discover homes'}</span>
            </a>
          </div>
        </div>

        <div className="company-agent-stage" aria-label={pl ? 'Zespół agentów Relok8' : 'Relok8 agent team'}>
          <AgentRelay locale={locale} />
        </div>

        {/* Bottom Scroll Indicator */}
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
      {/* 5. INTERACTIVE EARLY ACCESS SECTION */}
      <section className="bg-[#FAFAFB] py-16 sm:py-24 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="bg-white border border-slate-200 text-slate-950 rounded-3xl p-8 sm:p-12 shadow-xl grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-6">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold uppercase tracking-wider">
                <Globe className="w-3.5 h-3.5 text-indigo-600" />
                <span>{pl ? 'Wczesny dostęp do marketplace' : 'Marketplace Early Access'}</span>
              </span>
              <h2 className="font-[var(--font-display)] text-3xl sm:text-5xl font-black tracking-tight text-slate-950 leading-tight">
                {pl ? 'Dołącz do relok8.online.' : 'Join relok8.online early access.'}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {pl
                  ? 'Bądź jedną z pierwszych osób powiadomionych o nowych ogłoszeniach pokoi, funkcjach Tenant OS oraz ekspansji na kolejne miasta w Polsce i Europie.'
                  : 'Be among the first to hear when new rooms launch on relok8.online, Tenant OS mobile apps arrive, and city corridors expand.'}
              </p>
              <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-700">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>{pl ? 'Lublin i cała Polska' : 'Poland Launch Hub'}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>{pl ? 'Zero prowizji agencji' : 'Zero Broker Fees'}</span>
                </span>
              </div>
            </div>

            <div className="lg:col-span-6 bg-slate-50 border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = e.currentTarget;
                  const emailInput = form.elements.namedItem('earlyEmail') as HTMLInputElement;
                  if (emailInput && emailInput.value.trim()) {
                    const statusEl = form.querySelector('#early-success-msg');
                    if (statusEl) statusEl.classList.remove('hidden');
                    form.reset();
                  }
                }}
                className="space-y-4"
                noValidate
              >
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    {pl ? 'Jestem:' : 'I am joining as:'}
                  </label>
                  <div className="grid grid-cols-3 gap-2 text-xs font-semibold">
                    {[
                      { id: 'tenant', label: pl ? 'Najemca' : 'Tenant' },
                      { id: 'landlord', label: pl ? 'Właściciel' : 'Landlord' },
                      { id: 'partner', label: pl ? 'Partner / Inwestor' : 'Partner / Investor' },
                    ].map((role) => (
                      <label
                        key={role.id}
                        className="flex items-center justify-center p-3 rounded-xl border border-slate-200 bg-white hover:border-indigo-600 cursor-pointer text-slate-900 transition-colors has-[:checked]:border-indigo-600 has-[:checked]:bg-indigo-50 has-[:checked]:text-indigo-900"
                      >
                        <input type="radio" name="earlyRole" value={role.id} defaultChecked={role.id === 'tenant'} className="sr-only" />
                        <span>{role.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="earlyEmail" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                    {pl ? 'Adres e-mail' : 'Email address'}
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="earlyEmail"
                      name="earlyEmail"
                      type="email"
                      required
                      placeholder={pl ? 'nazwa@domena.pl' : 'name@domain.com'}
                      className="flex-1 px-4 py-3 rounded-xl border border-slate-300 text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600 bg-white"
                    />
                    <button
                      type="submit"
                      className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold whitespace-nowrap transition-transform cursor-pointer shadow-xs"
                    >
                      {pl ? 'Zapisz się' : 'Request access'}
                    </button>
                  </div>
                </div>

                <div id="early-success-msg" className="hidden p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    {pl
                      ? 'Dziękujemy! Twój e-mail został zapisany na listę wczesnego dostępu Relok8.'
                      : 'Success! Your email has been added to the Relok8 early access waitlist.'}
                  </span>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
