import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { SupportedLocale } from '../utils/formatters';
import { TermsOfServiceDraft } from './TermsOfServiceDraft';

interface LegalTermsPrivacyPageProps {
  view: 'terms' | 'privacy' | 'cookies';
  onBack: () => void;
  locale?: SupportedLocale;
}

export const LegalTermsPrivacyPage: React.FC<LegalTermsPrivacyPageProps> = ({
  view,
  onBack,
  locale = 'en'
}) => {
  const isTerms = view === 'terms';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-36 sm:pb-24 text-left font-sans">
      <div className="max-w-[900px] mx-auto px-4 sm:px-6 pt-4 sm:pt-8 space-y-6 sm:space-y-8">
        
        {/* Back navigation */}
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs text-indigo-600 hover:text-indigo-800 font-semibold cursor-pointer p-1 -ml-1 rounded-md hover:bg-indigo-50"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{locale === 'pl' ? 'Wróć do ogłoszeń' : 'Back to marketplace'}</span>
        </button>

        {/* Title */}
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight">
            {view === 'cookies' ? (locale === 'pl' ? 'Polityka plików cookies' : 'Cookie Policy') : isTerms ? (locale === 'pl' ? 'Regulamin usługi Relok8' : 'Relok8 Terms of Service') : (locale === 'pl' ? 'Polityka prywatności i RODO' : 'Privacy Policy & RODO / GDPR Compliance')}
          </h1>
          <p className="text-xs text-slate-500">
            {isTerms || view === 'privacy'
              ? (locale === 'pl' ? 'Projekt · dane operatora wymagają uzupełnienia' : 'Draft · operator details outstanding')
              : (locale === 'pl' ? 'Ostatnia aktualizacja: 29 listopada 2026 r.' : 'Last updated: 29 November 2026')}
          </p>
        </div>

        {/* Body content */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6 text-xs sm:text-sm text-slate-600 leading-relaxed">
          {view === 'cookies' ? (
            <>
              <section className="space-y-2"><h2>{locale === 'pl' ? '1. Niezbędne technologie' : '1. Essential technologies'}</h2><p>{locale === 'pl' ? 'Serwis korzysta z technologii przeglądarki do obsługi logowania, bezpieczeństwa, preferencji i działania funkcji platformy.' : 'The service uses browser technologies to support authentication, security, preferences and platform functionality.'}</p></section>
              <section className="space-y-2"><h2>{locale === 'pl' ? '2. Preferencje i analityka' : '2. Preferences and analytics'}</h2><p>{locale === 'pl' ? 'Możesz wybrać akceptację lub wyłącznie niezbędne technologie w panelu cookies. Serwis korzysta również z narzędzi pomiaru ruchu. Informacje o przetwarzaniu danych znajdują się w polityce prywatności.' : 'You can choose acceptance or essential-only in the cookie notice. The service also uses traffic measurement tools. See the privacy policy for information about data processing.'}</p></section>
              <section className="space-y-2"><h2>{locale === 'pl' ? '3. Zarządzanie ustawieniami' : '3. Managing settings'}</h2><p>{locale === 'pl' ? 'Ustawienia przeglądarki pozwalają usuwać lub blokować dane witryn. Może to wpłynąć na logowanie i zapamiętywanie preferencji. Pytania kieruj na privacy@relok8.online.' : 'Browser settings allow you to clear or block site data. This may affect sign-in and saved preferences. Contact privacy@relok8.online with questions.'}</p></section>
            </>
          ) : isTerms ? (
            <TermsOfServiceDraft locale={locale} />
          ) : (
            <>
              <section role="note" className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-4 text-amber-950 space-y-2">
                <h2 className="text-base font-extrabold">{locale === 'pl' ? 'PROJEKT — ADMINISTRATOR DANYCH NIEZIDENTYFIKOWANY' : 'DRAFT — DATA CONTROLLER NOT IDENTIFIED'}</h2>
                <p>{locale === 'pl'
                  ? 'Właściciel produktu potwierdził, że operator nie został jeszcze zarejestrowany. Niniejsza informacja nie wskazuje rzeczywistego administratora i nie jest gotowa do użycia jako informacja RODO. Przed zbieraniem danych należy uzupełnić tożsamość administratora i sprawdzić podstawy prawne, cele, retencję oraz odbiorców z polskim prawnikiem.'
                  : 'The product owner confirmed that the operator has not yet been registered. This notice does not identify the actual data controller and is not ready to serve as the GDPR collection notice. Before collecting data, complete the controller identity and review the legal bases, purposes, retention, and recipients with Polish counsel.'}</p>
              </section>
              <section className="space-y-2">
                <h2 className="text-base font-bold text-slate-900">{locale === 'pl' ? "1. Administrator danych osobowych" : "1. Data Controller (Administrator Danych Osobowych)"}</h2>
                <p>
                  {locale === 'pl' ? "Relok8 (relok8.online) działa jako niezależny serwis internetowy łączący nowych najemców, ustępujących najemców i wynajmujących w Polsce. Platforma jest dostępna dla użytkowników lokalnych i zagranicznych. Niniejsza informacja opisuje sposób przetwarzania danych osobowych zgodnie z rozporządzeniem (UE) 2016/679 (RODO) i właściwym prawem polskim." : "Relok8 (relok8.online) operates as an independent peer-to-peer web service connecting incoming renters, outgoing tenants and landlords in Poland. The platform is open to local and international users. This notice explains how the service is designed to handle personal data under Regulation (EU) 2016/679 (GDPR / RODO) and applicable Polish law."}
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-bold text-slate-900">{locale === 'pl' ? "2. Dane przetwarzane w celu kojarzenia najemców i wynajmujących" : "2. Data Processed for Tenant & Landlord Matching"}</h2>
                <p>
                  {locale === 'pl' ? "W zależności od używanych funkcji przetwarzamy identyfikatory kont, imiona i nazwiska, zweryfikowane adresy e-mail, numery telefonów i dane profilu, opisy i adresy ogłoszeń, zdjęcia, wiadomości, preferencje, rejestry zgód i techniczne dzienniki bezpieczeństwa. Autor ogłoszenia musi podać prywatny numer telefonu wynajmującego oraz jego adres e-mail lub potwierdzić, że nie jest jeszcze dostępny. Dane kontaktowe nie są wyświetlane publicznie. Adres e-mail służy do zaproszenia wynajmującego do procesu zatwierdzania nieruchomości, a adres autora ogłoszenia do ograniczonych przypomnień do czasu uzupełnienia brakującego adresu. Wykorzystujemy te informacje do działania, zabezpieczania i ulepszania serwisu i nie sprzedajemy ich pośrednikom reklamowym." : "Depending on the features you use, we process account identifiers, names, verified email, phone and profile details, listing descriptions and addresses, uploaded listing photos, messages, preferences, consent records and technical security logs. A listing author must provide the landlord’s private phone number and either provide the landlord’s email address or confirm that it is not yet available. These contact details are not displayed publicly. We use the email to invite the landlord into the property approval workflow and use the listing author’s email for limited reminders until the missing landlord email is added. We use this information to operate, secure and improve the service and do not sell it to advertising brokers."}
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-bold text-slate-900">{locale === 'pl' ? "3. Twoje prawa wynikające z RODO" : "3. Your Rights Under RODO"}</h2>
                <p>
                  {locale === 'pl' ? "Z zastrzeżeniem warunków i wyjątków wynikających z obowiązującego prawa możesz zażądać dostępu, sprostowania, przeniesienia, ograniczenia przetwarzania lub usunięcia danych albo wnieść sprzeciw, kontaktując się z privacy@relok8.online. Możemy być zobowiązani do zweryfikowania Twojej tożsamości i zachowania ograniczonej dokumentacji ze względów prawnych lub bezpieczeństwa." : "Subject to the conditions and exceptions in applicable law, you may request access, correction, export, restriction, objection or erasure by contacting privacy@relok8.online. We may need to verify your identity and retain limited records where law or security requirements apply."}
                </p>
              </section>
            </>
          )}
        </div>

      </div>
    </div>
  );
};
