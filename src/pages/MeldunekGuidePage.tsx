import React from 'react';
import { ArrowLeft, CheckCircle2, FileText, Building2, Shield, ShieldCheck } from 'lucide-react';
import { SupportedLocale } from '../utils/formatters';

interface MeldunekGuidePageProps {
  fromPlace?: boolean;
  onBack: () => void;
  onBrowseRooms: () => void;
  locale?: SupportedLocale;
}

export const MeldunekGuidePage: React.FC<MeldunekGuidePageProps> = ({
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
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold uppercase tracking-wider border border-emerald-200">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>{pl ? 'Przewodnik Meldunkowy 2026' : 'Expat & Student Guide 2026'}</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
            {pl
              ? 'Pokoje ze zgodą na meldunek: Poradnik zameldowania i PESEL w Polsce'
              : 'Rooms with Meldunek Allowed: Poland Address Registration & PESEL Guide'}
          </h1>
          <p className="text-xs sm:text-base text-slate-600 leading-relaxed">
            {pl
              ? 'Wszystko, co zagraniczni studenci, pracownicy i najemcy w Polsce muszą wiedzieć o zameldowaniu i automatycznym nadaniu numeru PESEL.'
              : 'Everything foreign students and working expats in Poland need to know about registering their residence (zameldowanie) and getting a PESEL number.'}
          </p>
        </div>

        {/* Core Notice */}
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-emerald-950 space-y-2">
          <h2 className="text-sm font-bold flex items-center gap-2 text-emerald-900">
            <Shield className="w-4 h-4 text-emerald-700" />
            <span>{pl ? 'Prawo do zameldowania w wynajmowanym lokalu' : 'Address registration rights in Poland'}</span>
          </h2>
          <p className="text-xs sm:text-sm text-emerald-800 leading-relaxed">
            {pl
              ? 'Zameldowanie to obowiązek administracyjny potwierdzający fakt zamieszkiwania pod danym adresem. Nie daje ono praw własności do lokalu. Na Relok8 każde ogłoszenie wprost wskazuje, czy zgoda na zameldowanie na pobyt czasowy jest potwierdzona.'
              : 'Address registration (meldunek) is an administrative confirmation of residence that does not grant property ownership rights. On Relok8, every listing explicitly specifies whether landlord consent for temporary address registration is verified.'}
          </p>
        </div>

        {/* Checklist */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-600" />
              <span>{pl ? 'Jakie dokumenty są potrzebne?' : 'What Documents Do You Need?'}</span>
            </h2>
            <ul className="text-xs text-slate-600 space-y-2.5">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span><strong>{pl ? 'Paszport lub Dowód Osobisty' : 'Valid Passport or EU National ID'}</strong> {pl ? '(plus wiza lub Karta Pobytu dla obywateli spoza UE).' : '(plus visa or Karta Pobytu if non-EU citizen).'}</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span><strong>{pl ? 'Umowa najmu lub aneks cesji' : 'Lease Agreement or Cesja Agreement'}</strong> {pl ? 'potwierdzająca prawo do lokalu.' : 'proving your legal right to occupy the property.'}</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span><strong>{pl ? 'Formularz zgłoszenia pobytu czasowego' : 'Registration Form (Zgłoszenie pobytu czasowego)'}</strong> {pl ? 'wypełniony w urzędzie gminy lub online.' : 'completed and printed or filled at the municipal office.'}</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span><strong>{pl ? 'Zgoda wynajmującego' : 'Landlord signature or confirmation'}</strong> {pl ? '(wzór zawarty w procedurze Relok8).' : '(Relok8 provides this standard).'}</span>
              </li>
            </ul>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-indigo-600" />
              <span>{pl ? 'Gdzie się udać w Twoim mieście?' : 'Where Do You Go in Your City?'}</span>
            </h2>
            <ul className="text-xs text-slate-600 space-y-2.5">
              <li>
                <strong className="text-slate-900 block">Warszawa:</strong>
                Urząd Dzielnicy właściwy dla Twojej dzielnicy (np. Mokotów: ul. Rakowiecka 25/27, Śródmieście: ul. Nowogrodzka 43).
              </li>
              <li>
                <strong className="text-slate-900 block">Kraków:</strong>
                Urząd Miasta Krakowa (al. Powstania Warszawskiego 10 lub os. Zgody 2).
              </li>
              <li>
                <strong className="text-slate-900 block">Wrocław:</strong>
                Centrum Obsługi Mieszkańca (ul. Zapolskiej 4 lub pl. Nowy Targ).
              </li>
              <li>
                <strong className="text-slate-900 block">Lublin & Gdańsk:</strong>
                Urząd Miasta Lublin (ul. Wieniawska 14) / Urząd Miejski w Gdańsku (ul. Nowe Ogrody 8/12).
              </li>
            </ul>
          </div>
        </div>

        {/* PESEL Number */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-3">
          <h2 className="text-lg font-bold text-slate-900">
            {pl ? 'Jak uzyskać numer PESEL przy zameldowaniu?' : 'How Do You Get a PESEL Number with Meldunek?'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {pl
              ? 'Podczas meldunku na pobyt czasowy powyżej 30 dni cudzoziemiec otrzymuje polski numer PESEL automatycznie i bezpłatnie podczas tej samej wizyty w urzędzie. Nie jest wymagany osobny wniosek o podstawę prawną, jeśli przedstawiasz ważną umowę najmu.'
              : 'When you complete your temporary address registration (zameldowanie na pobyt czasowy powyżej 30 dni) at the city office as a foreigner, the office automatically issues your official Polish PESEL number at the same appointment, free of charge. You do not need a separate legal basis petition when registering an address with an active lease.'}
          </p>
        </div>

        {/* CTA */}
        <div className="text-center pt-4">
          <button
            type="button"
            onClick={onBrowseRooms}
            className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm transition-colors cursor-pointer"
          >
            {pl ? 'Przeglądaj pokoje ze zgodą na meldunek →' : 'Browse Rooms with Meldunek Allowed →'}
          </button>
        </div>
      </div>
    </div>
  );
};
