import React, { useState } from 'react';
import {
  Building2,
  FileCheck2,
  Home,
  KeyRound,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react';
import { ReadinessStatus, READINESS_LABELS } from '../../data/companyContent';

export function ReadinessBadge({
  status,
  locale = 'en',
}: {
  status: ReadinessStatus;
  locale?: 'en' | 'pl';
}) {
  const meta = READINESS_LABELS[status];
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-[var(--radius-sm)] border text-[11px] font-semibold tracking-wide ${meta.toneClass}`}
    >
      {locale === 'pl' ? meta.pl : meta.en}
    </span>
  );
}

/**
 * Hero layered platform diagram for relok8.tech home page.
 * Uses strictly approved Relok8 brand colours (#111827, #FFFFFF, #6366F1, #A78BFA, #FF716D).
 */
export const HeroPlatformStackVisual: React.FC<{ locale?: 'en' | 'pl' }> = ({ locale = 'en' }) => {
  const pl = locale === 'pl';
  return (
    <div
      className="relative rounded-2xl border border-slate-700/80 bg-[#0F172A] p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.45)] text-left overflow-hidden"
      aria-label={pl ? 'Podgląd architektury platformy Relok8' : 'Relok8 platform architecture preview'}
    >
      {/* Subtle architectural grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(circle at 85% 15%, rgba(99,102,241,0.38), transparent 45%), radial-gradient(circle at 15% 85%, rgba(255,113,109,0.22), transparent 40%)',
        }}
      />

      <div className="relative space-y-4">
        {/* Conceptual Window Header */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src="/relok8-mark.svg" alt="" className="w-6 h-6 shrink-0" width={24} height={24} />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">
                {pl ? 'Architektura operacyjna Relok8' : 'Relok8 Connected Stack'}
              </p>
              <p className="text-[11px] font-mono text-slate-400 truncate">
                relok8.online · relok8.io · relok8.tech
              </p>
            </div>
          </div>
          <span className="text-[11px] font-mono text-indigo-300 bg-indigo-500/10 border border-indigo-400/30 rounded-md px-2 py-0.5 shrink-0">
            {pl ? 'Podgląd systemu' : 'System blueprint'}
          </span>
        </div>

        {/* Layer 1: Discovery & Transition (.online) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono text-indigo-300">relok8.online</span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-indigo-200 bg-indigo-500/15 px-1.5 py-0.5 rounded">
                {pl ? 'Dostępne' : 'Live'}
              </span>
            </div>
            <p className="text-sm font-semibold text-white">
              {pl ? 'Marketplace i cesje najmu' : 'Discovery & Lease Handovers'}
            </p>
            <p className="text-xs text-slate-400 leading-relaxed">
              {pl
                ? 'Pokoje, mieszkania, zgoda wynajmującego i przekazanie najmu.'
                : 'Rooms, replacement matching, landlord review & structured handover.'}
            </p>
          </div>

          <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono text-violet-300">relok8.io</span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-violet-200 bg-violet-500/15 px-1.5 py-0.5 rounded">
                {pl ? 'W rozwoju' : 'OS Preview'}
              </span>
            </div>
            <p className="text-sm font-semibold text-white">Tenant OS &amp; Landlord OS</p>
            <p className="text-xs text-slate-400 leading-relaxed">
              {pl
                ? 'Codzienne zarządzanie najmem, usterki i izolowane dokumenty.'
                : 'Ongoing occupancy operations, issues & isolated tenancy files.'}
            </p>
          </div>
        </div>

        {/* Layer 2: Canonical Property DNA core */}
        <div className="rounded-xl p-4 bg-gradient-to-r from-indigo-950/90 via-slate-900 to-slate-900 border border-indigo-500/40 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-400 shrink-0" aria-hidden="true" />
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-200">
                Property DNA
              </span>
            </div>
            <span className="text-[11px] font-mono text-slate-300">
              {pl ? 'Trwały rekord lokalu' : 'Canonical Unit Graph'}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-[11px]">
            <div className="rounded-lg bg-slate-950/70 border border-slate-800 px-2.5 py-2">
              <span className="block text-slate-400">{pl ? 'Lokal' : 'Unit Record'}</span>
              <span className="font-mono text-white font-semibold">PL · Address ID</span>
            </div>
            <div className="rounded-lg bg-slate-950/70 border border-slate-800 px-2.5 py-2">
              <span className="block text-slate-400">{pl ? 'Najmy' : 'Tenancies'}</span>
              <span className="font-mono text-violet-300 font-semibold">
                {pl ? 'Izolowane' : 'Privacy-scoped'}
              </span>
            </div>
            <div className="rounded-lg bg-slate-950/70 border border-slate-800 px-2.5 py-2">
              <span className="block text-slate-400">{pl ? 'Zgody' : 'Permissions'}</span>
              <span className="font-mono text-rose-300 font-semibold">
                {pl ? 'Wg roli' : 'Role-bound'}
              </span>
            </div>
          </div>
        </div>

        {/* Layer 3: Intelligence & Ledger foundation */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
          <div className="inline-flex items-center gap-2 rounded-lg bg-slate-900 border border-slate-800 px-3 py-2 text-slate-200">
            <img src="/onlo-icon.svg" alt="" className="w-4 h-4 shrink-0" width={16} height={16} />
            <span className="font-medium">Onlo AI</span>
            <span className="text-slate-500">·</span>
            <span className="text-slate-400">{pl ? 'Wiedza + kontekst' : 'Grounded assistant'}</span>
          </div>
          <div className="inline-flex items-center gap-2 rounded-lg bg-slate-900 border border-slate-800 px-3 py-2 text-slate-200">
            <Wallet className="w-4 h-4 text-[#FF716D] shrink-0" aria-hidden="true" />
            <span className="font-medium">Relok8 Pay</span>
            <span className="text-slate-500">·</span>
            <span className="text-slate-400">{pl ? 'Planowane rozliczenia' : 'Planned ledger rails'}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Interactive 4-stage lifecycle flow for Homepage Section 02 & /company/platform.
 */
export const ConnectedLifecycleDiagram: React.FC<{ locale?: 'en' | 'pl' }> = ({ locale = 'en' }) => {
  const pl = locale === 'pl';
  const [selectedStage, setSelectedStage] = useState<number>(0);

  const stages = [
    {
      index: '01',
      title: pl ? 'Poszukiwanie i dopasowanie' : 'Find & Transition',
      domain: 'relok8.online',
      icon: Home,
      detail: pl
        ? 'Najemcy znajdują pokój lub osobę na swoje miejsce. Właściciel ocenia kandydatów i wydaje pisemną zgodę przed przekazaniem.'
        : 'Incoming renters discover rooms and outgoing tenants introduce replacements—with explicit landlord review before handover.',
    },
    {
      index: '02',
      title: pl ? 'Wspólny rekord Property DNA' : 'Anchor to Property DNA',
      domain: 'Property DNA',
      icon: Layers,
      detail: pl
        ? 'Każde mieszkanie ma jeden trwały profil fizyczny. Dane o budynku zostają na lata, ale dokumenty i rozliczenia każdego najemcy są ściśle izolowane.'
        : 'Each physical home keeps a durable structural profile while every tenancy gets an encrypted, isolated boundary.',
    },
    {
      index: '03',
      title: pl ? 'Codzienne operacje najmu' : 'Live & Operate Together',
      domain: 'relok8.io',
      icon: Wrench,
      detail: pl
        ? 'Tenant OS daje mieszkańcowi jedno miejsce na umowę, zgłoszenia i rachunki. Landlord OS daje właścicielowi kontrolę bez utraty historii lokalu.'
        : 'Tenant OS serves daily living even before a landlord joins; Landlord OS connects permissions, maintenance, and continuity.',
    },
    {
      index: '04',
      title: pl ? 'Kolejny najem bez resetu' : 'Transition Without Resetting',
      domain: 'Onlo + Relok8',
      icon: FileCheck2,
      detail: pl
        ? 'Gdy przychodzi czas wyprowadzki, zweryfikowane dane lokalu wracają na relok8.online za zgodą właściciela — bez zaczynania od zera.'
        : 'When it is time to move again, verified unit details bridge smoothly back to relok8.online with landlord consent.',
    },
  ];

  const active = stages[selectedStage];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 shadow-[var(--shadow-xs)] space-y-6 text-left">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3" role="tablist" aria-label={pl ? 'Etapy cyklu mieszkania' : 'Housing lifecycle stages'}>
        {stages.map((stage, idx) => {
          const Icon = stage.icon;
          const isSelected = idx === selectedStage;
          return (
            <button
              key={stage.index}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSelectedStage(idx)}
              className={`min-h-11 rounded-xl p-4 text-left border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${
                isSelected
                  ? 'bg-[#111827] text-white border-[#111827] shadow-[var(--shadow-raised)]'
                  : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-indigo-50/60 hover:border-indigo-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className={`font-mono text-xs font-semibold ${isSelected ? 'text-indigo-300' : 'text-indigo-600'}`}>
                  {stage.index}
                </span>
                <Icon className={`w-4 h-4 ${isSelected ? 'text-indigo-300' : 'text-slate-500'}`} aria-hidden="true" />
              </div>
              <p className={`text-sm font-semibold ${isSelected ? 'text-white' : 'text-slate-900'}`}>
                {stage.title}
              </p>
              <p className={`text-[11px] font-mono mt-1 ${isSelected ? 'text-slate-300' : 'text-slate-500'}`}>
                {stage.domain}
              </p>
            </button>
          );
        })}
      </div>

      <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-mono uppercase tracking-wider text-indigo-700 font-semibold">
            {active.index} · {active.domain}
          </p>
          <p className="text-sm sm:text-base text-slate-700 leading-relaxed max-w-3xl">
            {active.detail}
          </p>
        </div>
      </div>
    </div>
  );
};

/**
 * Property DNA vs Private Tenancy isolation architectural blueprint.
 */
export const PropertyDnaIsolationDiagram: React.FC<{ locale?: 'en' | 'pl' }> = ({ locale = 'en' }) => {
  const pl = locale === 'pl';
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-8 shadow-[var(--shadow-xs)] space-y-6 text-left">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200">
        <div>
          <p className="text-xs font-mono uppercase tracking-wider text-indigo-600 font-semibold">
            {pl ? 'Model izolacji danych' : 'Privacy & Continuity Model'}
          </p>
          <h3 className="text-lg font-bold text-slate-900 mt-0.5">
            {pl ? 'Co zostaje z lokalem vs. co pozostaje prywatne dla najmu' : 'What persists with the building vs. what stays isolated per tenancy'}
          </h3>
        </div>
        <ReadinessBadge status="partial" locale={locale} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Persistent layer */}
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-5 space-y-3">
          <div className="flex items-center gap-2 text-indigo-800">
            <Building2 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="text-sm font-bold">
              {pl ? 'Trwałe Property DNA (zostaje z mieszkaniem)' : 'Persistent Property DNA (stays with the home)'}
            </span>
          </div>
          <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
            <li className="flex items-start gap-2">
              <span className="font-mono text-indigo-600 font-bold">·</span>
              <span>{pl ? 'Znormalizowany adres, metraż, piętro i układ pomieszczeń' : 'Normalized address fingerprint, area (m²), floor & unit layout'}</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-mono text-indigo-600 font-bold">·</span>
              <span>{pl ? 'Strukturalna historia usterek technicznych i wyposażenia' : 'Structural maintenance history, fixtures & utility setup'}</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-mono text-indigo-600 font-bold">·</span>
              <span>{pl ? 'Relacje właściciela i uprawnienia do zarządzania ogłoszeniem' : 'Landlord verification & explicit advertising permissions'}</span>
            </li>
          </ul>
        </div>

        {/* Isolated layer */}
        <div className="rounded-xl border border-slate-200 bg-[#111827] text-white p-5 space-y-3">
          <div className="flex items-center gap-2 text-violet-300">
            <Lock className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="text-sm font-bold text-white">
              {pl ? 'Izolowany najem (zero wycieku między lokatorami)' : 'Privacy-Isolated Tenancy Boundary (zero cross-tenant leakage)'}
            </span>
          </div>
          <ul className="space-y-2 text-xs sm:text-sm text-slate-300">
            <li className="flex items-start gap-2">
              <span className="font-mono text-violet-300 font-bold">·</span>
              <span>{pl ? 'Prywatne dokumenty (umowa, załączniki, potwierdzenia wpłat)' : 'Lease PDFs, handover attachments, ID/meldunek files & receipts'}</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-mono text-violet-300 font-bold">·</span>
              <span>{pl ? 'Rejestr opłat, zaliczek i kaucji danego okresu najmu' : 'Tenancy-specific ledger entries, deposit terms & schedules'}</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-mono text-violet-300 font-bold">·</span>
              <span>{pl ? 'Prywatne wątki wiadomości i indywidualna historia rozmów z Onlo' : 'Participant message threads & scoped Onlo session history'}</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

/**
 * Focused workspace preview widget usable on Tenant OS, Landlord OS, Onlo, and Pay pages.
 */
export const ProductSurfacePreview: React.FC<{
  variant: 'tenant-os' | 'landlord-os' | 'onlo' | 'payments';
  locale?: 'en' | 'pl';
}> = ({ variant, locale = 'en' }) => {
  const pl = locale === 'pl';

  if (variant === 'tenant-os') {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-[var(--shadow-raised)] text-left">
        <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <Home className="w-4 h-4 text-indigo-400" aria-hidden="true" />
            <span className="font-semibold">relok8.io · Tenant OS Preview</span>
          </div>
          <span className="font-mono text-[11px] text-slate-400">
            {pl ? 'Koncepcja interfejsu' : 'Design preview'}
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-4 bg-slate-50 border-b md:border-b-0 md:border-r border-slate-200 p-4 space-y-2 text-xs">
            <div className="rounded-lg bg-white border border-slate-200 p-2.5 font-semibold text-slate-900">
              ul. Lipowa 18/4 · Lublin
              <span className="block text-[11px] font-mono font-normal text-slate-500 mt-0.5">
                {pl ? 'Tryb najemcy (bez właściciela)' : 'Tenant-first mode'}
              </span>
            </div>
            {[
              pl ? 'Przegląd najmu' : 'Home overview',
              pl ? 'Property DNA' : 'Property DNA',
              pl ? 'Płatności i rachunki' : 'Bills & schedule',
              pl ? 'Dokumenty (prywatne)' : 'Private vault',
              pl ? 'Zgłoszenia usterek' : 'Maintenance',
              pl ? 'Przekazanie / Cesja' : 'Early handover',
            ].map((item, i) => (
              <div
                key={item}
                className={`px-2.5 py-2 rounded-lg font-medium ${
                  i === 0 ? 'bg-indigo-50 text-indigo-700 font-semibold' : 'text-slate-600'
                }`}
              >
                {item}
              </div>
            ))}
          </div>
          <div className="md:col-span-8 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs text-slate-500">{pl ? 'Aktywny najem' : 'Active Tenancy'}</p>
                <p className="text-base font-bold text-slate-900">2026-10-01 → 2027-06-30</p>
              </div>
              <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                {pl ? 'Zaproś właściciela' : 'Invite landlord anytime'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-slate-200 p-3">
                <span className="text-slate-500">{pl ? 'Czynsz miesięczny' : 'Monthly total'}</span>
                <span className="block text-base font-bold text-slate-900 tnum mt-0.5">2 450 PLN</span>
              </div>
              <div className="rounded-xl border border-slate-200 p-3">
                <span className="text-slate-500">{pl ? 'Otwarte zgłoszenia' : 'Open issues'}</span>
                <span className="block text-base font-bold text-slate-900 tnum mt-0.5">1 · Heating valve</span>
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600 flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" aria-hidden="true" />
              <span>
                {pl
                  ? 'Dokumenty najemcy są odizolowane od poprzednich i kolejnych lokatorów tego adresu.'
                  : 'Tenancy documents stay strictly isolated from prior or future occupants.'}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'landlord-os') {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-[var(--shadow-raised)] text-left">
        <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-violet-300" aria-hidden="true" />
            <span className="font-semibold">relok8.io · Landlord OS</span>
          </div>
          <span className="font-mono text-[11px] text-slate-400">
            {pl ? 'Panel portfela' : 'Unit governance'}
          </span>
        </div>
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            {[
              { label: pl ? 'Lokale w Property DNA' : 'Property DNA units', val: 'Canonical Graph' },
              { label: pl ? 'Zgody na ogłoszenia' : 'Listing permissions', val: 'Per-unit explicit' },
              { label: pl ? 'Wnioski o przejęcie' : 'Takeover approvals', val: 'Audited steps' },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <span className="text-slate-500 block">{stat.label}</span>
                <span className="font-semibold text-slate-900 mt-0.5 block">{stat.val}</span>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs">
            <div className="p-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-slate-900">{pl ? 'Kandydat do przejęcia najmu' : 'Replacement candidate review'}</p>
                <p className="text-slate-500">{pl ? 'Weryfikacja terminu, czynszu i zgody na cesję' : 'Confirm move-in window, deposit arrangement & consent'}</p>
              </div>
              <span className="px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-700 font-semibold shrink-0">
                {pl ? 'Wymaga decyzji' : 'Approval step'}
              </span>
            </div>
            <div className="p-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-slate-900">{pl ? 'Ciągłość historii technicznej' : 'Structural maintenance timeline'}</p>
                <p className="text-slate-500">{pl ? 'Zachowana przy zmianie najemcy' : 'Preserved cleanly across tenant handovers'}</p>
              </div>
              <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 font-semibold shrink-0">
                {pl ? 'Property DNA' : 'Unit-level'}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'onlo') {
    return (
      <div className="rounded-2xl border border-slate-700 bg-[#0F172A] text-white p-5 space-y-4 shadow-[var(--shadow-raised)] text-left">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <img src="/onlo-icon.svg" alt="" className="w-7 h-7" width={28} height={28} />
            <div>
              <p className="text-sm font-bold text-white">Onlo AI</p>
              <p className="text-[11px] text-slate-400">
                {pl ? 'Oparty na źródłach i faktach ogłoszenia' : 'Grounded in verified knowledge & unit context'}
              </p>
            </div>
          </div>
          <Sparkles className="w-4 h-4 text-indigo-300" aria-hidden="true" />
        </div>
        <div className="space-y-3 text-xs">
          <div className="rounded-xl bg-slate-900 border border-slate-800 p-3 text-slate-200">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block mb-1">
              {pl ? 'Pytanie najemcy' : 'Tenant question'}
            </span>
            {pl
              ? 'Czy to ogłoszenie ma wliczony czynsz administracyjny i jak działa meldunek?'
              : 'Is czynsz included in this total monthly rent, and what should I verify before meldunek?'}
          </div>
          <div className="rounded-xl bg-indigo-950/60 border border-indigo-500/40 p-3.5 text-slate-100 space-y-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-300 block">
              {pl ? 'Odpowiedź Onlo z cytowaniami' : 'Onlo response with grounded sources'}
            </span>
            <p className="leading-relaxed">
              {pl
                ? 'Na podstawie danych oferty [0] czynsz administracyjny nie jest oznaczony jako wliczony — potwierdź dokładną kwotę z właścicielem. Wymogi meldunku zależą od dokumentów i potwierdzenia tytułu prawnego [1].'
                : 'Based on the listing record [0], czynsz is listed separately—confirm the exact monthly split directly. Meldunek depends on local registration documents and landlord/contract confirmation [1].'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // payments
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-[var(--shadow-raised)] text-left">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <Wallet className="w-5 h-5 text-indigo-600" aria-hidden="true" />
          <span className="text-sm font-bold text-slate-900">Relok8 Pay · Ledger Model</span>
        </div>
        <ReadinessBadge status="planned" locale={locale} />
      </div>
      <div className="space-y-2 text-xs font-mono">
        {[
          { kind: 'rent_schedule', status: 'scheduled', note: pl ? 'Planowany harmonogram najmu' : 'Planned tenancy schedule' },
          { kind: 'deposit_record', status: 'awaiting_provider', note: pl ? 'Brak aktywnego depozytu online' : 'Online escrow checkout disabled' },
          { kind: 'reservation_fee', status: 'awaiting_provider', note: pl ? 'Wymaga podłączenia dostawcy PSP' : 'Awaiting regulated PSP rails' },
        ].map((row) => (
          <div key={row.kind} className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold text-slate-800">{row.kind}</span>
            <span className="text-slate-500">{row.note}</span>
            <span className="px-2 py-0.5 rounded bg-slate-200/80 text-slate-700 text-[11px]">{row.status}</span>
          </div>
        ))}
      </div>
      <p className="text-xs text-slate-600 leading-relaxed">
        {pl
          ? 'Uwaga: Relok8 nie przyjmuje obecnie płatności online, kaucji ani środków powierniczych. Wszystkie płatności odbywają się bezpośrednio między uczestnikami.'
          : 'Transparency note: Relok8 checkout is not enabled today and Relok8 does not hold rent, deposits, or client escrow funds.'}
      </p>
    </div>
  );
};

export const IconsSummaryRow: React.FC<{ locale?: 'en' | 'pl' }> = ({ locale = 'en' }) => {
  const pl = locale === 'pl';
  const items = [
    { icon: Users, label: pl ? 'Najemcy lokalni i międzynarodowi' : 'Local & international renters' },
    { icon: KeyRound, label: pl ? 'Właściciele i zarządcy' : 'Independent & portfolio landlords' },
    { icon: ShieldCheck, label: pl ? 'Uprawnienia i dziennik audytu' : 'Role-bound permissions & audit trail' },
  ];
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div key={item.label} className="flex items-center gap-2.5 text-xs font-medium text-slate-300">
            <Icon className="w-4 h-4 text-indigo-400 shrink-0" aria-hidden="true" />
            <span>{item.label}</span>
          </div>
        );
      })}
    </div>
  );
};
