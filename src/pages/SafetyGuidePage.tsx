import React from 'react';
import { ArrowLeft, Shield, AlertTriangle, FileText } from 'lucide-react';
import { SupportedLocale } from '../utils/formatters';

interface SafetyGuidePageProps {
  fromPlace?: boolean;
  onBack: () => void;
  onBrowseRooms: () => void;
  locale?: SupportedLocale;
}

export const SafetyGuidePage: React.FC<SafetyGuidePageProps> = ({
  onBack,
  fromPlace,
  onBrowseRooms,
  locale = 'en'
}) => {
  const pl = locale === 'pl';
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-36 sm:pb-24 text-left font-sans">
      <div className="r8-motion-page max-w-[1000px] mx-auto px-4 sm:px-6 pt-4 sm:pt-8 space-y-6 sm:space-y-10">
        
        {/* Back navigation */}
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs text-indigo-600 hover:text-indigo-800 font-semibold cursor-pointer p-1 -ml-1 rounded-md hover:bg-indigo-50"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{fromPlace ? (locale === 'pl' ? 'Wróć do usług' : 'Back to services') : pl ? 'Wróć do ogłoszeń' : 'Back to marketplace'}</span>
        </button>

        {/* Hero */}
        <div className="space-y-2.5 sm:space-y-3 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 text-rose-800 text-xs font-bold uppercase tracking-wider border border-rose-200">
            <Shield className="w-3.5 h-3.5 text-rose-600" />
            <span>{pl ? 'Zasady Bezpiecznego Najmu' : 'Expat Safety Protocol'}</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
            {pl
              ? 'Bezpieczny najem w Polsce: Jak unikać oszustw i chronić kaucję'
              : 'Trust, Safety & Rental Scam Prevention in Poland'}
          </h1>
          <p className="text-xs sm:text-base text-slate-600 leading-relaxed">
            {pl
              ? 'Praktyczne wskazówki dla najemców, studentów i obcokrajowców w Polsce: weryfikacja właściciela, ochrona kaucji i prawidłowy protokół zdawczo-odbiorczy.'
              : 'Essential guidelines for international students, Erasmus participants, and expats to avoid housing scams, phantom landlords, and illegal deposit withholding in Polish cities.'}
          </p>
        </div>

        {/* Red Flags Card */}
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-rose-950 space-y-3">
          <h2 className="text-sm font-bold flex items-center gap-2 text-rose-900">
            <AlertTriangle className="w-4 h-4 text-rose-700" />
            <span>{pl ? 'Najczęstsze sygnały ostrzegawcze (Red Flags)' : 'Top 4 Rental Scam Red Flags in Polish Cities'}</span>
          </h2>
          <ul className="text-xs text-rose-900 space-y-2 leading-relaxed">
            <li>
              <strong>{pl ? '1. "Jestem za granicą, wpłać zaliczkę przed oglądaniem":' : '1. "I am out of the country, wire money first":'}</strong>{' '}
              {pl
                ? 'Żądanie przelewu przez Western Union, Revolut czy kryptowaluty przed fizycznym obejrzeniem lokalu i poznaniem dotychczasowego najemcy to pewna próba wyłudzenia.'
                : 'Any seller claiming to be abroad asking for Western Union or untraced transfers before you see the apartment or meet the departing tenant is an immediate scam.'}
            </li>
            <li>
              <strong>{pl ? '2. Odmowa prawa do meldunku:' : '2. Refusal of written Meldunek:'}</strong>{' '}
              {pl
                ? 'Właściciel kategorycznie zabraniający meldunku często unika podatków lub wynajmuje lokal bezprawnie.'
                : 'Landlords who forbid address registration (meldunek) are often evading tax or sub-leasing illegally.'}
            </li>
            <li>
              <strong>{pl ? '3. Brak protokołu zdawczo-odbiorczego:' : '3. Missing Handover Protocol:'}</strong>{' '}
              {pl
                ? 'Nigdy nie wprowadzaj się bez spisanego protokołu ze stanami liczników i listą istniejących uszkodzeń.'
                : 'Never move in without signing a detailed handover protocol documenting utility meter numbers and existing scuffs.'}
            </li>
            <li>
              <strong>{pl ? '4. Opłaty za samo obejrzenie lokalu:' : '4. Unofficial upfront viewing fees:'}</strong>{' '}
              {pl
                ? 'Zanim zapłacisz za usługę pośrednictwa lub oględziny, sprawdź kto pobiera opłatę, za co, oraz warunki uzgodnionej umowy. Płatności Relok8 są obecnie wyłączone.'
                : 'Before paying for a brokerage or viewing service, verify who is charging, what the charge covers and the terms you agreed to. Relok8 checkout is currently disabled.'}
            </li>
          </ul>
        </div>

        {/* Handover Inspection Protocol */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-4">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-600" />
            <span>{pl ? 'Protokół Zdawczo-Odbiorczy' : 'The Handover Inspection Protocol (Protokół Zdawczo-Odbiorczy)'}</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {pl
              ? 'Protokół zdawczo-odbiorczy to kluczowy dokument formalny w polskim prawie najmu, chroniący Twoją kaucję. Rejestruje on stan wyposażenia, liczbę przekazanych kluczy oraz stany liczników prądu, wody i gazu w dniu przekazania lokalu.'
              : 'The inspection protocol is the legal document in Poland that records the condition of the apartment, the number of keys handed over, and the exact electricity, water, and heating meter readings on the date of handover. Relok8 coordinates this document to protect your security deposit.'}
          </p>
        </div>

        {/* CTA */}
        <div className="text-center pt-4">
          <button
            type="button"
            onClick={onBrowseRooms}
            className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm transition-colors cursor-pointer"
          >
            {pl ? 'Przeglądaj zweryfikowane pokoje na Relok8 →' : 'Explore Verified Safe Rooms on Relok8 →'}
          </button>
        </div>

      </div>
    </div>
  );
};
