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
    </div>
  );
};
