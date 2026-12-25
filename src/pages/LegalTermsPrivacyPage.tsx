import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { SupportedLocale } from '../utils/formatters';
import { TermsOfServiceDraft } from './TermsOfServiceDraft';
import { resolveSiteScope, Relok8SiteScope } from '../utils/domains';

interface LegalTermsPrivacyPageProps {
  view: 'terms' | 'privacy' | 'cookies';
  onBack: () => void;
  locale?: SupportedLocale;
  /** Explicit for embedded previews; production resolves this from the hostname. */
  siteScope?: Relok8SiteScope;
}

export const LegalTermsPrivacyPage: React.FC<LegalTermsPrivacyPageProps> = ({
  view,
  onBack,
  locale = 'en',
  siteScope
}) => {
  const isTerms = view === 'terms';
  const resolvedScope = siteScope ?? resolveSiteScope();
  const isCompany = resolvedScope === 'company';
  const backLabel = isCompany
    ? (locale === 'pl' ? 'Wróć do relok8.tech' : 'Back to relok8.tech')
    : (locale === 'pl' ? 'Wróć do marketplace' : 'Back to marketplace');

  const renderCompanyLegal = () => {
    if (view === 'cookies') {
      return (
        <>
          <section className="space-y-2"><h2>{locale === 'pl' ? '1. Niezbędne technologie' : '1. Essential technologies'}</h2><p>{locale === 'pl' ? 'Relok8.tech używa niezbędnych technologii do dostarczania strony, ochrony przed nadużyciami, zapamiętywania języka oraz utrzymania bezpieczeństwa.' : 'Relok8.tech uses essential technologies to deliver the site, prevent abuse, remember language preferences and maintain security.'}</p></section>
          <section className="space-y-2"><h2>{locale === 'pl' ? '2. Analityka i preferencje' : '2. Analytics and preferences'}</h2><p>{locale === 'pl' ? 'Opcjonalne pomiary są uruchamiane zgodnie z wyborem w banerze cookies. Preferencje dotyczą tej strony i nie zmieniają ustawień relok8.online.' : 'Optional measurement is enabled according to your cookie-banner choice. These preferences apply to this site and do not change settings on relok8.online.'}</p></section>
          <section className="space-y-2"><h2>{locale === 'pl' ? '3. Marketplace ma własne zasady' : '3. The marketplace has its own policy'}</h2><p>{locale === 'pl' ? 'Jeśli przejdziesz do relok8.online, sprawdź jego odrębną politykę cookies przed korzystaniem z wyszukiwania, wiadomości lub ogłoszeń.' : 'If you continue to relok8.online, review its separate cookie policy before using discovery, messaging or listing features.'}</p></section>
        </>
      );
    }
    if (view === 'privacy') {
      return (
        <>
          <section role="note" className="rounded-2xl border border-indigo-200 bg-indigo-50 p-4 text-indigo-950 space-y-2"><h2 className="text-base font-extrabold">{locale === 'pl' ? 'Zakres tej informacji' : 'Scope of this notice'}</h2><p>{locale === 'pl' ? 'Ta polityka dotyczy informacyjnej strony relok8.tech. Dane kont, ogłoszeń, wiadomości i procesów najmu z relok8.online podlegają odrębnej polityce marketplace.' : 'This notice covers the informational relok8.tech site. Account, listing, message and tenancy data handled on relok8.online is governed by the marketplace privacy policy.'}</p></section>
          <section className="space-y-2"><h2>{locale === 'pl' ? '1. Dane kontaktowe i techniczne' : '1. Contact and technical data'}</h2><p>{locale === 'pl' ? 'Możemy przetwarzać dane, które przekazujesz w wiadomości do zespołu, oraz ograniczone dane techniczne potrzebne do dostarczenia i ochrony strony. Nie używaj relok8.tech do przesyłania dokumentów najmu, danych płatniczych ani wrażliwych danych innych osób.' : 'We may process information you include in a message to the team and limited technical data required to deliver and secure the site. Do not use relok8.tech to submit tenancy documents, payment-card details or another person’s sensitive data.'}</p></section>
          <section className="space-y-2"><h2>{locale === 'pl' ? '2. Twoje prawa i kontakt' : '2. Your rights and contact'}</h2><p>{locale === 'pl' ? 'W sprawach dotyczących tej strony napisz na privacy@relok8.online. Przed publikacją finalnej informacji operator musi uzupełnić swoją prawidłową tożsamość, podstawy prawne, retencję i odbiorców oraz zweryfikować je z doradcą.' : 'For questions about this site, contact privacy@relok8.online. Before publishing a final notice, the operator must complete and verify its legal identity, lawful bases, retention and recipients with qualified advice.'}</p></section>
        </>
      );
    }
    return (
      <>
        <section className="space-y-2"><h2>{locale === 'pl' ? '1. Strona informacyjna' : '1. Informational site'}</h2><p>{locale === 'pl' ? 'Relok8.tech przedstawia firmę, wizję i architekturę produktu. Nie jest miejscem zawierania umów najmu, składania wniosków, obsługi płatności ani zaciągania zobowiązań wobec właściciela lub najemcy.' : 'Relok8.tech presents the company, its vision and product architecture. It is not the place to form a tenancy agreement, submit an application, process a payment or create an obligation to a landlord or tenant.'}</p></section>
        <section className="space-y-2"><h2>{locale === 'pl' ? '2. Przejście do platformy' : '2. Moving to the platform'}</h2><p>{locale === 'pl' ? 'Funkcje wyszukiwania, ogłoszeń, wiadomości, zgód wynajmującego i ewentualnych przyszłych opłat działają według regulaminu i polityki prywatności relok8.online. Przed użyciem tych funkcji zapoznaj się z dokumentami marketplace.' : 'Discovery, listing, messaging, landlord-approval and any future paid features operate under the terms and privacy policy published on relok8.online. Review those marketplace documents before using those features.'}</p></section>
        <section className="space-y-2"><h2>{locale === 'pl' ? '3. Treści, dostępność i brak porad' : '3. Content, availability and no advice'}</h2><p>{locale === 'pl' ? 'Treści na relok8.tech mają charakter informacyjny i mogą opisywać funkcje planowane lub koncepcyjne. Nie są poradą prawną, finansową ani techniczną i nie stanowią obietnicy uruchomienia funkcji w określonym terminie.' : 'Content on relok8.tech is informational and may describe planned or conceptual features. It is not legal, financial or technical advice and does not promise that a feature will launch by a particular date.'}</p></section>
        <section className="space-y-2"><h2>{locale === 'pl' ? '4. Kontakt i zmiany' : '4. Contact and changes'}</h2><p>{locale === 'pl' ? 'Pytania dotyczące strony kieruj na info@relok8.online. Ostateczne dane operatora, data wejścia w życie i procedura reklamacyjna muszą zostać uzupełnione z rzeczywistych dokumentów przed publikacją wiążących warunków.' : 'Send questions about this site to info@relok8.online. The operator’s verified details, effective date and complaint route must be completed from actual records before binding terms are published.'}</p></section>
      </>
    );
  };

  return (
    <div data-site-scope={resolvedScope} className="min-h-screen bg-slate-50 text-slate-900 pb-36 sm:pb-24 text-left font-sans">
      <div className="max-w-[900px] mx-auto px-4 sm:px-6 pt-4 sm:pt-8 space-y-6 sm:space-y-8">
        
        {/* Back navigation */}
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs text-indigo-600 hover:text-indigo-800 font-semibold cursor-pointer p-1 -ml-1 rounded-md hover:bg-indigo-50"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{backLabel}</span>
        </button>

        {/* Title */}
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight">
            {isCompany
              ? (view === 'cookies' ? (locale === 'pl' ? 'Polityka cookies relok8.tech' : 'relok8.tech Cookie Policy') : isTerms ? (locale === 'pl' ? 'Warunki strony relok8.tech' : 'relok8.tech Website Terms') : (locale === 'pl' ? 'Polityka prywatności relok8.tech' : 'relok8.tech Privacy Notice'))
              : view === 'cookies' ? (locale === 'pl' ? 'Polityka plików cookies' : 'Cookie Policy') : isTerms ? (locale === 'pl' ? 'Regulamin usługi Relok8' : 'Relok8 Terms of Service') : (locale === 'pl' ? 'Polityka prywatności i RODO' : 'Privacy Policy & RODO / GDPR Compliance')}
          </h1>
          <p className="text-xs text-slate-500">
            {isTerms || view === 'privacy'
              ? (isCompany
                ? (locale === 'pl' ? 'Zakres firmy · dokument wymaga danych operatora' : 'Company scope · operator details outstanding')
                : (locale === 'pl' ? 'Zakres marketplace · dane operatora wymagają uzupełnienia' : 'Marketplace scope · operator details outstanding'))
              : (locale === 'pl' ? 'Ostatnia aktualizacja: 29 listopada 2026 r.' : 'Last updated: 29 November 2026')}
          </p>
        </div>

        {/* Body content */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6 text-xs sm:text-sm text-slate-600 leading-relaxed">
          {isCompany ? renderCompanyLegal() : view === 'cookies' ? (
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
