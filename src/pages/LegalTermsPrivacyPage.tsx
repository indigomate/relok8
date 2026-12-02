import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { SupportedLocale } from '../utils/formatters';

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
  const isCookies = view === 'cookies';
  const pl = locale === 'pl';
  const title = isTerms
    ? (pl ? 'Warunki korzystania i zasady cesji najmu' : 'Terms of Service & Lease Assignment Policy')
    : isCookies
      ? (pl ? 'Polityka plików cookie i pamięci przeglądarki' : 'Cookie & Browser Storage Policy')
      : (pl ? 'Polityka prywatności i zgodność z RODO' : 'Privacy Policy & RODO / GDPR Compliance');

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
            {title}
          </h1>
          <p className="text-xs text-slate-500">
            {pl ? 'Ostatnia aktualizacja: 29 listopada 2026 · W miejscach wskazanych poniżej obowiązuje prawo polskie' : 'Last updated: 29 November 2026 · Polish law applies where specified below'}
          </p>
        </div>

        {/* Body content */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6 text-xs sm:text-sm text-slate-600 leading-relaxed">
          {isTerms ? (
            <>
              <section className="space-y-2">
                <h2 className="text-base font-bold text-slate-900">{pl ? '1. Charakter platformy' : '1. Nature of the Platform'}</h2>
                <p>
                  {pl ? 'Relok8 (relok8.online) jest platformą technologiczną, która pomaga obecnym najemcom, kandydatom na nowych najemców i wynajmującym komunikować się w sprawie możliwego przejęcia najmu w Polsce. Relok8 nie jest stroną umowy najmu, nie świadczy porad prawnych, nie działa jako agencja nieruchomości i nie przechowuje kaucji ani innych środków klientów.' : 'Relok8 (relok8.online) is a technology platform that helps outgoing tenants, prospective replacement tenants and landlords communicate about a possible lease takeover in Poland. Relok8 is not a party to the lease, does not provide legal advice, does not act as a real estate agency and does not hold deposits or other client funds.'}
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-bold text-slate-900">{pl ? '2. Wymóg zgody wynajmującego' : '2. Landlord Consent Requirement'}</h2>
                <p>
                  {pl ? 'Użytkownicy powinni sprawdzić swoją umowę i uzyskać wymaganą pisemną zgodę wynajmującego lub upoważnionego przedstawiciela przed uznaniem przejęcia najmu za skuteczne. Forma prawna i skutki uzgodnienia zależą od umowy i okoliczności; w razie wątpliwości należy zasięgnąć profesjonalnej porady.' : 'Users must review their lease and obtain the written approval required from the landlord or an authorised representative before relying on any takeover arrangement. The legal form and effect of an arrangement depend on the contract and circumstances; users should obtain professional advice when unsure.'}
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-bold text-slate-900">{pl ? '3. Kaucje i protokół zdawczo-odbiorczy' : '3. Security Deposits & Inspection Protocol'}</h2>
                <p>
                  {pl ? 'Uczestnicy powinni udokumentować stan lokalu, przekazane klucze, odczyty liczników oraz uzgodnienia dotyczące kaucji. Relok8 nie gwarantuje zwrotu kaucji i nie rozstrzyga sporów między uczestnikami.' : 'Participants should document the property condition, keys, utility readings and their agreed deposit arrangement. Relok8 does not guarantee a deposit refund or decide any dispute between participants.'}
                </p>
              </section>
            </>
          ) : isCookies ? (
            <>
              <section className="space-y-2">
                <h2 className="text-base font-bold text-slate-900">{pl ? '1. Niezbędna pamięć przeglądarki' : '1. Essential browser storage'}</h2>
                <p>{pl
                  ? 'Relok8 zapisuje w przeglądarce niezbędne ustawienia, takie jak wybór języka, potwierdzenie tego komunikatu, zapisane ogłoszenia, bezpieczny stan wersji roboczej oraz identyfikator bieżącej sesji Onlo. Dane te pomagają utrzymać wybrane ustawienia i działanie funkcji między wizytami.'
                  : 'Relok8 stores essential settings in your browser, including your language choice, acknowledgement of this notice, saved listing references, safe draft state and the current Onlo session reference. This storage keeps your chosen settings and features working between visits.'}</p>
              </section>
              <section className="space-y-2">
                <h2 className="text-base font-bold text-slate-900">{pl ? '2. Logowanie i pomiar działania' : '2. Sign-in and service measurement'}</h2>
                <p>{pl
                  ? 'Clerk może używać niezbędnych mechanizmów sesji do bezpiecznego logowania. Relok8 korzysta z Vercel Web Analytics do zbiorczego pomiaru działania serwisu; rozwiązanie nie służy do tworzenia profili reklamowych ani sprzedaży danych osobowych.'
                  : 'Clerk may use essential session mechanisms to keep sign-in secure. Relok8 uses Vercel Web Analytics for aggregate service measurement; it is not used to build advertising profiles or sell personal data.'}</p>
              </section>
              <section className="space-y-2">
                <h2 className="text-base font-bold text-slate-900">{pl ? '3. Twoje ustawienia' : '3. Your controls'}</h2>
                <p>{pl
                  ? 'Możesz usunąć lokalne dane Relok8 w ustawieniach przeglądarki. Wylogowanie kończy sesję konta. Zablokowanie niezbędnej pamięci może uniemożliwić zapisywanie języka, wersji roboczych, ulubionych ogłoszeń lub stanu logowania.'
                  : 'You can clear Relok8 local storage through your browser settings. Signing out ends your account session. Blocking essential storage may prevent language, draft, saved-listing or sign-in state from working correctly.'}</p>
              </section>
            </>
          ) : (
            <>
              <section className="space-y-2">
                <h2 className="text-base font-bold text-slate-900">{pl ? '1. Administrator danych osobowych' : '1. Data Controller (Administrator Danych Osobowych)'}</h2>
                <p>
                  {pl ? 'Relok8 (relok8.online) działa jako niezależny serwis internetowy łączący nowych najemców, obecnych najemców i wynajmujących w Polsce. Platforma jest dostępna dla użytkowników lokalnych i zagranicznych. Niniejsza informacja opisuje sposób przetwarzania danych osobowych zgodnie z rozporządzeniem (UE) 2016/679 (RODO) i właściwym prawem polskim.' : 'Relok8 (relok8.online) operates as an independent peer-to-peer web service connecting incoming renters, outgoing tenants and landlords in Poland. The platform is open to local and international users. This notice explains how the service is designed to handle personal data under Regulation (EU) 2016/679 (GDPR / RODO) and applicable Polish law.'}
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-bold text-slate-900">{pl ? '2. Dane przetwarzane w procesie łączenia najemców i wynajmujących' : '2. Data Processed for Tenant & Landlord Matching'}</h2>
                <p>
                  {pl ? 'W zależności od używanych funkcji przetwarzamy identyfikatory konta, imię i nazwisko, zweryfikowany adres e-mail, numer telefonu i dane profilu, opisy i adresy ogłoszeń, przesłane zdjęcia, wiadomości, preferencje, rejestry zgód oraz techniczne logi bezpieczeństwa. Autor ogłoszenia musi podać prywatny numer telefonu wynajmującego oraz jego adres e-mail albo potwierdzić, że adres nie jest jeszcze znany. Dane kontaktowe nie są wyświetlane publicznie. Adres e-mail służy do zaproszenia wynajmującego do procesu zatwierdzania, a adres autora ogłoszenia — do ograniczonej liczby przypomnień do czasu uzupełnienia brakującego adresu. Dane wykorzystujemy do działania, zabezpieczania i ulepszania serwisu; nie sprzedajemy ich pośrednikom reklamowym.' : 'Depending on the features you use, we process account identifiers, names, verified email, phone and profile details, listing descriptions and addresses, uploaded listing photos, messages, preferences, consent records and technical security logs. A listing author must provide the landlord’s private phone number and either provide the landlord’s email address or confirm that it is not yet available. These contact details are not displayed publicly. We use the email to invite the landlord into the property approval workflow and use the listing author’s email for limited reminders until the missing landlord email is added. We use this information to operate, secure and improve the service and do not sell it to advertising brokers.'}
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-bold text-slate-900">{pl ? '3. Twoje prawa wynikające z RODO' : '3. Your Rights Under RODO'}</h2>
                <p>
                  {pl ? 'Z zastrzeżeniem warunków i wyjątków wynikających z prawa możesz zażądać dostępu, sprostowania, eksportu, ograniczenia przetwarzania, wnieść sprzeciw lub zażądać usunięcia danych, kontaktując się z privacy@relok8.online. Możemy poprosić o potwierdzenie tożsamości i zachować ograniczone dane, jeżeli wymagają tego przepisy lub względy bezpieczeństwa.' : 'Subject to the conditions and exceptions in applicable law, you may request access, correction, export, restriction, objection or erasure by contacting privacy@relok8.online. We may need to verify your identity and retain limited records where law or security requirements apply.'}
                </p>
              </section>
            </>
          )}
        </div>

      </div>
    </div>
  );
};
