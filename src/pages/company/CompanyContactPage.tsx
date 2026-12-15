import React, { useState } from 'react';
import { ArrowRight, Building2, Check, Copy, HelpCircle, Mail, ShieldCheck, Terminal } from 'lucide-react';
import { navigateTo } from '../../utils/router';
import { CompanySubpageHero } from '../../components/company/CompanyLayout';

export const CompanyContactPage: React.FC<{ locale: 'en' | 'pl' }> = ({ locale }) => {
  const pl = locale === 'pl';
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);

  const copyAddress = async (email: string) => {
    try {
      await navigator.clipboard.writeText(email);
      setCopiedEmail(email);
      window.setTimeout(() => setCopiedEmail((curr) => (curr === email ? null : curr)), 2500);
    } catch {
      setCopiedEmail(null);
    }
  };

  const prefix = pl ? '/pl' : '';

  return (
    <div className="text-left">
      <CompanySubpageHero
        route="company-contact"
        locale={locale}
        kicker={pl ? 'Kontakt i współpraca' : 'Contact & Inquiries'}
        title={
          pl
            ? 'Porozmawiajmy o partnerstwach, wdrożeniach i infrastrukturze Relok8.'
            : 'Reach the Relok8 team directly.'
        }
        subtitle={
          pl
            ? 'Bezpośrednie kanały kontaktu dla właścicieli mieszkań, partnerów instytucjonalnych, deweloperów API, prasy i zapytań o prywatność.'
            : 'Direct channels for landlords, housing operators, API integration partners, privacy inquiries, and media.'
        }
      />

      <section className="bg-white py-16 sm:py-20 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* General, Partnerships, Landlords & Press */}
            <div className="rounded-2xl border border-slate-200 bg-[#FAFAFB] p-6 sm:p-8 space-y-5">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
                  <Mail className="w-5 h-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {pl ? 'Zapytania ogólne, partnerstwa i prasa' : 'Partnerships, landlords & general inquiries'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {pl ? 'Zweryfikowany adres zespołu w Lublinie' : 'Direct verified team inbox'}
                  </p>
                </div>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed">
                {pl
                  ? 'Napisz do nas w sprawie pilotaży Landlord OS, współpracy uczelnianej, zapytań medialnych lub pytań dotyczących funkcjonowania platformy.'
                  : 'Reach out regarding Landlord OS pilots, university & student-housing partnerships, press requests, or corporate inquiries.'}
              </p>

              <div className="rounded-xl bg-white border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
                <a
                  href="mailto:info@relok8.online"
                  className="font-mono text-sm font-semibold text-indigo-700 hover:text-indigo-900 underline underline-offset-4"
                >
                  info@relok8.online
                </a>
                <button
                  type="button"
                  onClick={() => void copyAddress('info@relok8.online')}
                  className="min-h-11 px-3.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedEmail === 'info@relok8.online' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                      <span>{pl ? 'Skopiowano' : 'Copied'}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{pl ? 'Kopiuj adres' : 'Copy email'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Privacy & GDPR/RODO */}
            <div className="rounded-2xl border border-slate-200 bg-[#FAFAFB] p-6 sm:p-8 space-y-5">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {pl ? 'Prywatność, RODO i bezpieczeństwo danych' : 'Privacy, GDPR / RODO & data protection'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {pl ? 'Dedykowana skrzynka ds. ochrony danych' : 'Dedicated privacy contact'}
                  </p>
                </div>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed">
                {pl
                  ? 'Zapytania dotyczące praw osób zgodnie z RODO (UE 2016/679), wnioski o usunięcie lub wgląd w dane oraz zgłoszenia z zakresu bezpieczeństwa kieruj na dedykowany adres.'
                  : 'For GDPR / RODO data rights requests, privacy compliance documentation, or security disclosures across any Relok8 domain.'}
              </p>

              <div className="rounded-xl bg-white border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
                <a
                  href="mailto:privacy@relok8.online"
                  className="font-mono text-sm font-semibold text-indigo-700 hover:text-indigo-900 underline underline-offset-4"
                >
                  privacy@relok8.online
                </a>
                <button
                  type="button"
                  onClick={() => void copyAddress('privacy@relok8.online')}
                  className="min-h-11 px-3.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedEmail === 'privacy@relok8.online' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                      <span>{pl ? 'Skopiowano' : 'Copied'}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{pl ? 'Kopiuj adres' : 'Copy email'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          <div aria-live="polite" role="status" className="sr-only">
            {copiedEmail ? `${copiedEmail} ${pl ? 'skopiowano do schowka' : 'copied to clipboard'}` : ''}
          </div>

          {/* Dedicated Product & Technical Routing */}
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-slate-900">
              {pl ? 'Bezpośrednie ścieżki samoobsługowe' : 'Dedicated product & technical channels'}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <a
                href={`${prefix}/help`}
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo(`${prefix}/help`);
                }}
                className="rounded-2xl border border-slate-200 bg-white hover:border-indigo-300 p-6 space-y-3 transition-colors"
              >
                <HelpCircle className="w-5 h-5 text-indigo-600" aria-hidden="true" />
                <h3 className="text-base font-bold text-slate-900">
                  {pl ? 'Wsparcie najemców (Centrum Pomocy)' : 'Tenant & listing support (/help)'}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {pl
                    ? 'Zalogowani użytkownicy mogą wysłać zgłoszenie bezpośrednio do zespołu wsparcia i zapytać Onlo.'
                    : 'Signed-in marketplace users can submit verified support tickets and consult FAQ guidance.'}
                </p>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700">
                  <span>{pl ? 'Otwórz Centrum Pomocy' : 'Open Help Center'}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </a>

              <a
                href={`${prefix}/developers`}
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo(`${prefix}/developers`);
                }}
                className="rounded-2xl border border-slate-200 bg-white hover:border-indigo-300 p-6 space-y-3 transition-colors"
              >
                <Terminal className="w-5 h-5 text-indigo-600" aria-hidden="true" />
                <h3 className="text-base font-bold text-slate-900">
                  {pl ? 'Integracje i klucze API (/developers)' : 'API & webhook portal (/developers)'}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {pl
                    ? 'Dokumentacja OpenAPI 3.1, klucze uwierzytelniania oraz zarządzanie webhookami w czasie rzeczywistym.'
                    : 'Generate sandbox/live API keys, inspect OpenAPI specs, and test webhook deliveries directly.'}
                </p>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700">
                  <span>{pl ? 'Przejdź do Developer API' : 'Open Developer Portal'}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </a>

              <a
                href={`${prefix}/landlord`}
                onClick={(e) => {
                  e.preventDefault();
                  navigateTo(`${prefix}/landlord`);
                }}
                className="rounded-2xl border border-slate-200 bg-white hover:border-indigo-300 p-6 space-y-3 transition-colors"
              >
                <Building2 className="w-5 h-5 text-indigo-600" aria-hidden="true" />
                <h3 className="text-base font-bold text-slate-900">
                  {pl ? 'Panel dla właścicieli (/landlord)' : 'Landlord & approvals workspace'}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {pl
                    ? 'Otrzymałeś zaproszenie od najemcy lub chcesz przeglądać wnioski o przejęcie lokalu?'
                    : 'Invited by an outgoing tenant or managing handover approvals? Enter the Landlord OS workspace.'}
                </p>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700">
                  <span>{pl ? 'Otwórz panel właściciela' : 'Open Landlord OS'}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
