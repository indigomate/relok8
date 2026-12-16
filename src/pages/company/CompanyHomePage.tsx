import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Brain,
  Check,
  Code2,
  Compass,
  Globe,
  Home,
  Layers,
  Lock,
  ShieldCheck,
  Users,
  Wallet,
  X,
  ChevronDown,
} from 'lucide-react';
import { companyPath, domainPath } from '../../utils/domains';
import { navigateTo } from '../../utils/router';
import { PLATFORM_MODULES } from '../../data/companyContent';
import { ReadinessBadge } from '../../components/company/CompanyVisuals';
import { RentalLifecycleRail } from '../../components/RentalLifecycleRail';

interface PageProps {
  locale: 'en' | 'pl';
}

export const CompanyHomePage: React.FC<PageProps> = ({ locale }) => {
  const heroVideoRef = useRef<HTMLVideoElement>(null);
  const pl = locale === 'pl';
  const marketplaceUrl = locale === 'pl' ? '/pl' : '/';
  const osUrl = domainPath('io', locale);

  const trustPrinciples = [
    {
      icon: Lock,
      title: pl ? 'Ścisła izolacja najmu' : 'Strict tenancy isolation',
      desc: pl
        ? 'Dokumenty, rozliczenia i rozmowy pozostają prywatne dla danej umowy najmu.'
        : 'Documents, payments, and conversations stay private to each tenancy.',
    },
    {
      icon: ShieldCheck,
      title: pl ? 'Uprawnienia oparte na rolach' : 'Role-bound access control',
      desc: pl
        ? 'Najemcy, właściciele i zarządcy widzą tylko działania przypisane do ich roli.'
        : 'Tenants, landlords, and managers get access shaped around their role.',
    },
    {
      icon: ShieldCheck,
      title: pl ? 'Przejrzysta gotowość funkcji' : 'Honest readiness labeling',
      desc: pl
        ? 'Status każdej funkcji jasno pokazuje, co działa, a co jest w budowie.'
        : 'Clear status labels show what works today and what is still in progress.',
    },
    {
      icon: Code2,
      title: pl ? 'Otwarta warstwa API i webhooków' : 'Public OpenAPI & webhooks',
      desc: pl
        ? 'Klucze Bearer API z hashowaniem oraz podpisane webhooki HMAC-SHA256 łączą infrastrukturę Relok8 z zewnętrznymi narzędziami.'
        : 'Hashed Bearer credentials and HMAC-SHA256 signed webhooks connect Relok8 property and tenancy events to partner workflows.',
    },
  ];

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
        {/* Subtle radial atmosphere */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 85% 15%, rgba(99,102,241,0.35), transparent 50%), radial-gradient(circle at 15% 85%, rgba(167,139,250,0.2), transparent 45%)',
          }}
        />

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

        <div className="company-agent-stage" aria-label={pl ? 'Podgląd architektury Relok8' : 'Relok8 architecture preview'}>
          <video
            ref={heroVideoRef}
            className="company-stage-video"
            muted
            loop
            playsInline
            preload="metadata"
            aria-hidden="true"
            poster="/images/home-hero-katowice.webp"
          >
            <source src="/media/relok8-tech-hero.mp4" type="video/mp4" />
          </video>
          <div className="company-stage-topline">
            <span className="company-stage-orb" aria-hidden="true" />
            <span>{pl ? 'JEDEN SYSTEM · CAŁY CYKL NAJMU' : 'ONE SYSTEM · THE FULL RENTAL LIFECYCLE'}</span>
            <span className="company-stage-preview">{pl ? 'PODGLĄD' : 'SYSTEM PREVIEW'}</span>
          </div>
          <div className="company-stage-flow">
            <div className="company-stage-node">
              <span className="company-stage-index">01</span>
              <span><strong>{pl ? 'Odkryj i przejmij' : 'Discover & transition'}</strong><small>relok8.online</small></span>
              <span className="company-stage-status">{pl ? 'DZIAŁA' : 'LIVE'}</span>
            </div>
            <div className="company-stage-connector" aria-hidden="true" />
            <div className="company-stage-node">
              <span className="company-stage-index">02</span>
              <span><strong>Tenant OS · Landlord OS</strong><small>relok8.io</small></span>
              <span className="company-stage-status is-preview">{pl ? 'PODGLĄD' : 'PREVIEW'}</span>
            </div>
            <div className="company-stage-connector" aria-hidden="true" />
            <div className="company-stage-core">
              <span className="company-stage-core-icon"><Layers size={18} aria-hidden="true" /></span>
              <span><strong>Property DNA</strong><small>{pl ? 'Trwała pamięć lokalu · prywatność najmu' : 'Persistent property memory · private tenancies'}</small></span>
              <span className="company-stage-core-glow" aria-hidden="true" />
            </div>
          </div>
          <div className="company-stage-footer"><span>{pl ? 'Zaplanowany przepływ' : 'CONNECTED PROPERTY GRAPH'}</span><span>relok8.tech <ArrowRight size={13} aria-hidden="true" /></span></div>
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

      <section className="bg-white px-4 py-5 sm:px-6 sm:py-7" aria-label={pl ? 'Przegląd modelu biznesowego Relok8' : 'Relok8 business model overview'}>
        <div className="mx-auto max-w-7xl">
          <RentalLifecycleRail locale={locale} />
        </div>
      </section>

      {/* 2. THE BIGGER PROBLEM */}
      <section className="company-proof-section bg-white py-12 sm:py-16 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="max-w-3xl space-y-3">
            <p className="text-xs font-mono font-semibold uppercase tracking-[0.16em] text-indigo-600">
              01 · {pl ? 'Zaufanie w praktyce' : 'Trust, built into the workflow'}
            </p>
            <h2 className="font-[var(--font-display)] text-3xl sm:text-4xl font-black tracking-tight text-slate-950 leading-tight">
              {pl ? 'Przejrzysty najem. Prywatność na każdym etapie.' : 'Clearer renting, with privacy at every step.'}
            </h2>
          </div>
          <div className="company-proof-grid grid grid-cols-1 md:grid-cols-3 gap-3">
            {trustPrinciples.slice(0, 3).map((principle) => {
              const Icon = principle.icon;
              return (
                <article key={principle.title} className="company-proof-card flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-indigo-100 bg-indigo-50 text-indigo-700">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="space-y-1.5">
                    <h3 className="text-base font-semibold leading-snug text-slate-950">{principle.title}</h3>
                    <p className="text-sm leading-relaxed text-slate-600">{principle.desc}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. CONNECTED ECOSYSTEM ACROSS THREE DOMAINS */}
      <section className="bg-[#FAFAFB] py-16 sm:py-24 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-mono font-semibold uppercase tracking-[0.16em] text-indigo-600">
              02 · {pl ? 'Ekosystem trzech domen' : 'Connected ecosystem'}
            </p>
            <h2 className="font-[var(--font-display)] text-3xl sm:text-4xl font-black tracking-tight text-slate-950 leading-tight">
              {pl
                ? 'Trzy wyspecjalizowane domeny zasilające relok8.online.'
                : 'Three focused environments anchored to relok8.online.'}
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* .online */}
            <div className="rounded-3xl border border-indigo-200 bg-white p-8 flex flex-col justify-between space-y-6 shadow-sm">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-bold text-indigo-700">relok8.online</span>
                  <ReadinessBadge status="available" locale={locale} />
                </div>
                <h3 className="text-2xl font-black text-slate-900">
                  {pl ? 'Marketplace i przejęcia najmu' : 'Marketplace & Lease Transitions'}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {pl
                    ? 'Główny punkt wejścia: dwujęzyczna (EN/PL) platforma odkrywania pokoi i mieszkań oraz koordynacji przejęcia umowy najmu w Polsce — bez prowizji agencyjnych.'
                    : 'The primary marketplace gateway: bilingual room discovery, replacement matching, and direct landlord review workflows across Poland.'}
                </p>
              </div>
              <a
                href={marketplaceUrl}
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo(marketplaceUrl);
                }}
                className="inline-flex items-center gap-2 text-sm font-bold text-indigo-600 hover:text-indigo-900"
              >
                <span>{pl ? 'Otwórz marketplace' : 'Explore relok8.online'}</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>

            {/* .io */}
            <div className="rounded-3xl border border-slate-200 bg-white p-8 flex flex-col justify-between space-y-6 shadow-sm">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-bold text-violet-700">relok8.io</span>
                  <ReadinessBadge status="partial" locale={locale} />
                </div>
                <h3 className="text-2xl font-black text-slate-900">
                  {pl ? 'Relok8 OS (Tenant & Landlord)' : 'Relok8 Operating System'}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {pl
                    ? 'Przestrzeń operacyjna po wprowadzeniu się: Tenant OS dla codziennego najmu oraz Landlord OS do zarządzania relacjami, usterkami i przekazaniami.'
                    : 'Dedicated resident and landlord workspace for post-move-in tenancy management, maintenance tracking, isolated documents, and approval workflows.'}
                </p>
              </div>
              <a
                href={osUrl}
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo(osUrl);
                }}
                className="inline-flex items-center gap-2 text-sm font-bold text-violet-700 hover:text-violet-900"
              >
                <span>{pl ? 'Zobacz podgląd Relok8 OS' : 'Open Relok8 OS preview'}</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>

            {/* .tech */}
            <div className="rounded-3xl border border-slate-200 bg-white p-8 flex flex-col justify-between space-y-6 shadow-sm">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-bold text-indigo-700">relok8.tech</span>
                  <ReadinessBadge status="available" locale={locale} />
                </div>
                <h3 className="text-2xl font-black text-slate-900">
                  {pl ? 'Platforma, wizja i infrastruktura' : 'Platform, Vision & Infrastructure'}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {pl
                    ? 'Dom korporacyjny i techniczny Relok8: pełna architektura Property DNA, kierunek rozwoju produktów oraz otwarty portal API i webhooków.'
                    : 'Home of Relok8 company vision, product architecture across all five platform layers, trust principles, and our public Developer API portal.'}
                </p>
              </div>
              <a
                href={companyPath('/technology', locale)}
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo(companyPath('/technology', locale));
                }}
                className="inline-flex items-center gap-2 text-sm font-bold text-indigo-600 hover:text-indigo-900"
              >
                <span>{pl ? 'Technologia i portal API' : 'Explore technology & APIs'}</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 4. PLATFORM ARCHITECTURE: FIVE CORE MODULES */}
      <section className="bg-white py-16 sm:py-24 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-mono font-semibold uppercase tracking-[0.16em] text-indigo-600">
                03 · {pl ? 'Architektura platformy' : 'Platform architecture'}
              </p>
              <h2 className="font-[var(--font-display)] text-3xl sm:text-4xl font-black tracking-tight text-slate-950 leading-tight">
                {pl
                  ? 'Pięć połączonych warstw wokół marketplace.'
                  : 'Five connected capabilities anchored around relok8.online.'}
              </h2>
            </div>
            <a
              href={companyPath('/platform', locale)}
              onClick={(e) => {
                e.preventDefault();
                navigateTo(companyPath('/platform', locale));
              }}
              className="inline-flex items-center gap-2 text-sm font-bold text-indigo-600 hover:text-indigo-900 shrink-0"
            >
              <span>{pl ? 'Zobacz cały przegląd platformy' : 'View platform overview'}</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>

          <div className="company-module-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4 sm:gap-5">
            {PLATFORM_MODULES.map((mod) => {
              const iconMap = {
                'property-dna': Layers,
                'tenant-os': Home,
                'landlord-os': Building2,
                onlo: Brain,
                payments: Wallet,
              } as const;
              const Icon = iconMap[mod.id];
              const featured = mod.id === 'property-dna';
              return (
                <article
                  key={mod.id}
                  className={`company-module-card rounded-[24px] border border-slate-200 bg-white p-5 sm:p-6 flex flex-col justify-between gap-5 hover:border-indigo-300 ${featured ? 'md:col-span-2 lg:col-span-6 lg:grid lg:grid-cols-2 lg:items-center lg:gap-10 lg:p-8' : 'md:col-span-1 lg:col-span-3'}`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center">
                        <Icon className="w-6 h-6" aria-hidden="true" />
                      </span>
                      <ReadinessBadge status={mod.status} locale={locale} />
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-mono text-slate-500">{mod.domainTag}</p>
                      <h3 className="text-xl font-black text-slate-900">
                        {pl ? mod.namePl : mod.nameEn}
                      </h3>
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {pl ? mod.summaryPl : mod.summaryEn}
                    </p>
                  </div>

                  {featured && (
                    <div className="company-dna-preview" role="img" aria-label={pl ? 'Diagram relacji między profilem nieruchomości a prywatnym najmem' : 'Diagram connecting a property record with a private tenancy'}>
                      <div className="company-dna-preview-topline">
                        <span className="font-semibold">Property DNA</span>
                        <span className="font-mono">relok8.tech</span>
                      </div>
                      <div className="company-dna-preview-flow">
                        <div className="company-dna-preview-node"><Home aria-hidden="true" /><span>{pl ? 'Lokal' : 'Home'}</span><strong>{pl ? 'Profil trwały' : 'Persistent record'}</strong></div>
                        <ArrowRight className="company-dna-preview-arrow" aria-hidden="true" />
                        <div className="company-dna-preview-node"><Users aria-hidden="true" /><span>{pl ? 'Najem' : 'Tenancy'}</span><strong>{pl ? 'Dostęp wg roli' : 'Role-based access'}</strong></div>
                      </div>
                      <div className="company-dna-preview-foot"><Lock aria-hidden="true" />{pl ? 'Prywatne dane najemcy pozostają odizolowane' : 'Private tenancy data stays isolated'}</div>
                    </div>
                  )}

                  <a
                    href={companyPath(mod.subpath, locale)}
                    onClick={(e) => {
                      e.preventDefault();
                      navigateTo(companyPath(mod.subpath, locale));
                    }}
                    className="inline-flex items-center gap-2 text-sm font-bold text-indigo-600 hover:text-indigo-900"
                  >
                    <span>
                      {pl ? `Poznaj ${mod.namePl}` : `Explore ${mod.nameEn}`}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </a>
                </article>
              );
            })}
          </div>
        </div>
      </section>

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
