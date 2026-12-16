import type { SupportedLocale } from '../utils/formatters';

type Section = { title: string; body: string };

const sections: Record<'en' | 'pl', Section[]> = {
  en: [
    {
      title: '1. Who operates Relok8 and the status of this draft',
      body: 'The Relok8 operator has not yet supplied a confirmed legal name, legal form, registered or business address, registration number, tax identifiers, or telephone number. Those details are essential and must be completed from the actual operator records before these Terms are published or accepted. “Relok8” is a product name, not the identity of a contracting party. This is a pre-launch working draft; it does not form a user agreement and must not be used to collect a fee or represent that a registered operator exists.',
    },
    {
      title: '2. Scope and service status',
      body: 'Relok8 is intended to provide services through relok8.online (housing discovery, listings, saved homes, messaging and lease-transition coordination), relok8.io (tenancy and property workspaces), and relok8.tech (platform information and developer resources). Features may be unavailable, limited, in preview, or under development. Product descriptions and roadmaps are not a promise that a feature will launch by a particular date. Before launch, the operator must state which services are supplied under each contract and whether a user is acting as a consumer or for business purposes.',
    },
    {
      title: '3. Accounts and lawful use',
      body: 'You must provide accurate account information, keep login credentials secure, use only accounts you are authorized to use, and comply with laws and these Terms. You may not impersonate another person, bypass access controls, interfere with service security, or use Relok8 to discriminate unlawfully. You are responsible for activity carried out through your account, subject to mandatory law and security incidents outside your control.',
    },
    {
      title: '4. Listings, messages, and other user content',
      body: 'You remain responsible for content you submit, including listing details, photographs, messages, and documents. Submit only material you are entitled to use and share. Do not upload identity documents, payment-card information, or another person’s private information unless the specific workflow requires it and you have a lawful basis. You grant the operator a non-exclusive, worldwide, royalty-free licence, for as long as needed to provide, display, translate, secure, moderate, and support the service, to host and process your content for those purposes. You keep ownership of your content. The final licence, deletion, and backup terms require review against the actual data-retention design.',
    },
    {
      title: '5. Rental listings and agreements between participants',
      body: 'Relok8 helps users find one another and record steps they report. The people involved—not Relok8—must verify the home, authority to advertise, availability, rent, fees, deposit arrangements, documents, and the legal effect of any proposed replacement, assignment, sublease, or new lease. A listing, application, message, approval status, checklist, or handover mark does not by itself prove identity, ownership, landlord consent, payment, document validity, or that a rental agreement has been concluded. Do not move in, pay rent or a deposit, or treat a tenancy as transferred until the required agreement and consent have been obtained directly from the relevant parties. The required form and consent depend on the lease and the transaction; obtain independent advice where needed.',
    },
    {
      title: '6. Verification, moderation, and platform decisions',
      body: 'A verified email or account check confirms only the specific check described in the interface. It is not a general identity, ownership, credit, safety, or document check. The operator may review, restrict, label, remove, or disable content or access where reasonably necessary to comply with law, protect users, investigate abuse, or enforce clearly stated service rules. Decisions should be proportionate, explained to the affected user, and open to the complaint or appeal route required by applicable law. A clear, accessible notice route for illegal content and content complaints must be active before marketplace launch.',
    },
    {
      title: '7. Onlo, translation, and automated tools',
      body: 'Onlo and translation tools provide general information and drafting assistance. Their output may be incomplete, outdated, or wrong and is not legal, tax, financial, housing-eligibility, or safety advice. Check important information with the original documents, participants, public authorities, or a qualified adviser. Do not rely on an automated output as the sole basis for accepting or rejecting a housing applicant. Human users remain responsible for decisions and for checking generated drafts before sending them.',
    },
    {
      title: '8. Fees, rent, deposits, and payments',
      body: 'Relok8 checkout is currently disabled. The platform does not charge, collect, hold, transfer, or refund rent, deposits, reservation fees, or other participant funds, and does not provide escrow. Some product screens describe intended launch fees of PLN 49 once for an approved incoming tenant and PLN 49 per active tenancy month for a landlord; those displayed figures are not a request or authorization to pay through Relok8 while checkout is disabled. If paid services are introduced, the operator must first provide the contracting-party identity, total price and applicable tax, who supplies the paid service, duration, cancellation and complaint information, any statutory withdrawal information, and any recurring-payment consent. No recurring payment is authorized by these draft Terms alone.',
    },
    {
      title: '9. Relok8 OS, Property DNA, and developer services',
      body: 'Relok8 OS may let authorized participants organize tenancy records, maintenance requests, documents, reported payment schedules, and handover steps. Property DNA is a product design for separating persistent property information from private tenancy records; its availability and verification scope must be described accurately in the interface. A ledger entry records information and is not proof that money was paid. Online checkout, escrow, regulated payment services, and automated payouts are not enabled. API keys, webhooks, and integrations require separate developer terms and security instructions before production use.',
    },
    {
      title: '10. Prohibited activity and content notices',
      body: 'Do not publish unlawful, fraudulent, discriminatory, misleading, infringing, threatening, or privacy-invasive content; advertise a home without authority; evade platform safeguards; scrape or misuse personal data; or use the service to harass, scam, or unlawfully exclude people. Report suspected illegal content or a listing problem using the in-product report control or by contacting info@relok8.online with the content location, why it is unlawful or violates the rules, and any supporting details you can provide. The notice process must remain available without requiring an account where applicable law requires this. The operator must provide the legally required reasons and review route for moderation decisions.',
    },
    {
      title: '11. Privacy and personal data',
      body: 'The separate Privacy Policy describes personal-data processing and user rights. The current policy does not identify the actual data controller and must also be completed and reviewed before account data is collected. The final notice must state the controller’s identity, purposes, legal bases, recipients, retention, and rights. These Terms do not replace the required privacy notice or create consent for optional processing.',
    },
    {
      title: '12. Complaints, consumer rights, and service conformity',
      body: 'You may contact the service operator about a service problem at info@relok8.online; the final Terms must also state the operator’s postal or business address and an effective contact method. Complaints should identify the account or listing and explain the issue. This draft does not shorten any mandatory consumer right, including statutory rights relating to paid digital services, withdrawal from distance contracts where applicable, or remedies for non-conformity. Before a paid consumer contract is offered, the operator must supply the required pre-contract information and the applicable withdrawal instructions and form. Consumer disputes remain subject to mandatory statutory procedures and jurisdiction.',
    },
    {
      title: '13. Suspension, account closure, and changes',
      body: 'The operator may suspend or end access only on a lawful, proportionate basis and must give the user the notice, reasons, and review route required by law. Users should be able to stop using the service and request account closure through a clearly described process; deletion is subject to legal retention duties and the Privacy Policy. Material changes to these Terms must be communicated before they take effect, explain the reason, and not remove rights already accrued. A user who does not accept a material change must have any termination option required by law.',
    },
    {
      title: '14. Liability, governing law, and contact',
      body: 'Nothing in the final Terms may exclude or reduce liability or consumer rights where applicable law does not allow that exclusion. Polish law is intended to govern the service, without taking away mandatory protections available to a consumer in their country of residence or changing mandatory rules on competent courts. The final version must include the operator’s legal name and form, full address, relevant business-register name and number, NIP/VAT details where applicable, telephone number, working email address, effective date, and complaint address. Complete these from verified records; do not guess or use a planned company name.',
    },
  ],
  pl: [
    {
      title: '1. Operator Relok8 i status tego projektu regulaminu',
      body: 'Operator Relok8 nie podał jeszcze potwierdzonej firmy ani nazwy prawnej, formy prawnej, adresu siedziby lub działalności, numeru rejestrowego, identyfikatorów podatkowych ani numeru telefonu. Te dane są niezbędne i przed publikacją lub akceptacją regulaminu należy uzupełnić je na podstawie dokumentów rzeczywistego operatora. „Relok8” jest nazwą produktu, a nie oznaczeniem strony umowy. To projekt przedpremierowy; nie zawiera umowy z użytkownikiem i nie może służyć do pobierania opłat ani sugerować istnienia zarejestrowanego operatora.',
    },
    {
      title: '2. Zakres i status usług',
      body: 'Relok8 ma świadczyć usługi przez relok8.online (wyszukiwanie lokali, ogłoszenia, zapisane lokale, wiadomości i koordynacja zmian najemcy), relok8.io (przestrzenie do obsługi najmu i nieruchomości) oraz relok8.tech (informacje o platformie i zasoby dla deweloperów). Funkcje mogą być niedostępne, ograniczone, testowe lub w budowie. Opis produktu i plan rozwoju nie gwarantują uruchomienia funkcji w określonym terminie. Przed startem operator musi wskazać usługi objęte każdą umową oraz to, czy użytkownik działa jako konsument czy w związku z działalnością zawodową.',
    },
    {
      title: '3. Konto i zgodne z prawem korzystanie',
      body: 'Podawaj prawdziwe dane konta, zabezpieczaj dane logowania, korzystaj wyłącznie z kont, do których masz uprawnienia, i przestrzegaj prawa oraz regulaminu. Nie podszywaj się pod inne osoby, nie omijaj kontroli dostępu, nie naruszaj zabezpieczeń i nie używaj Relok8 do bezprawnej dyskryminacji. Odpowiadasz za działania na swoim koncie z uwzględnieniem bezwzględnie obowiązującego prawa i incydentów bezpieczeństwa poza Twoją kontrolą.',
    },
    {
      title: '4. Ogłoszenia, wiadomości i inne treści użytkowników',
      body: 'Odpowiadasz za treści, które przekazujesz, w tym dane ogłoszeń, zdjęcia, wiadomości i dokumenty. Udostępniaj tylko materiały, których możesz używać i które możesz przekazać. Nie przesyłaj dokumentów tożsamości, danych kart płatniczych ani prywatnych danych innych osób, chyba że dana funkcja tego wymaga i masz ku temu podstawę prawną. Udzielasz operatorowi niewyłącznej, ogólnoświatowej, nieodpłatnej licencji na czas potrzebny do świadczenia, wyświetlania, tłumaczenia, zabezpieczania, moderowania i obsługi usługi — w zakresie hostowania i przetwarzania treści w tych celach. Zachowujesz prawa do treści. Ostateczne zasady licencji, usuwania i kopii zapasowych należy sprawdzić względem rzeczywistego projektu retencji danych.',
    },
    {
      title: '5. Ogłoszenia najmu i umowy między uczestnikami',
      body: 'Relok8 pomaga użytkownikom znaleźć się nawzajem i zapisywać zgłaszane przez nich etapy. To uczestnicy, a nie Relok8, muszą sprawdzić lokal, uprawnienie do publikacji, dostępność, czynsz, opłaty, ustalenia dotyczące kaucji, dokumenty i skutki prawne proponowanego zastępstwa, przejęcia praw lub obowiązków, podnajmu albo nowej umowy najmu. Ogłoszenie, wniosek, wiadomość, status akceptacji, lista kontrolna lub potwierdzenie przekazania same w sobie nie dowodzą tożsamości, własności, zgody wynajmującego, zapłaty, ważności dokumentów ani zawarcia umowy najmu. Nie wprowadzaj się, nie płać czynszu ani kaucji i nie traktuj najmu jako przeniesionego, dopóki nie uzyskasz wymaganej umowy i zgody od właściwych osób. Wymagana forma i zgoda zależą od umowy oraz rodzaju transakcji; w razie potrzeby skorzystaj z niezależnej porady.',
    },
    {
      title: '6. Weryfikacja, moderacja i decyzje platformy',
      body: 'Zweryfikowany adres e-mail lub kontrola konta potwierdzają tylko zakres wyraźnie opisany w interfejsie. Nie stanowią ogólnej weryfikacji tożsamości, własności, zdolności kredytowej, bezpieczeństwa ani dokumentów. Operator może sprawdzić, ograniczyć, oznaczyć, usunąć lub wyłączyć treści albo dostęp, gdy jest to rozsądnie konieczne ze względu na prawo, ochronę użytkowników, badanie nadużyć lub egzekwowanie jasno opisanych zasad usługi. Decyzje powinny być proporcjonalne, wyjaśnione użytkownikowi i podlegać procedurze skargi lub odwołania wymaganej prawem. Przed uruchomieniem marketplace musi działać jasny i dostępny kanał zgłaszania nielegalnych treści i skarg dotyczących treści.',
    },
    {
      title: '7. Onlo, tłumaczenie i narzędzia automatyczne',
      body: 'Onlo i narzędzia tłumaczące dostarczają ogólnych informacji i pomocy w tworzeniu tekstu. Wynik może być niepełny, nieaktualny lub błędny; nie jest poradą prawną, podatkową, finansową, dotyczącą kwalifikacji mieszkaniowej ani bezpieczeństwa. Sprawdzaj istotne informacje w dokumentach źródłowych, u uczestników, właściwych urzędów lub wykwalifikowanego doradcy. Nie opieraj decyzji o przyjęciu lub odrzuceniu kandydata wyłącznie na wyniku automatycznym. Użytkownicy odpowiadają za decyzje i sprawdzenie szkiców przed wysłaniem.',
    },
    {
      title: '8. Opłaty, czynsz, kaucje i płatności',
      body: 'Checkout Relok8 jest obecnie wyłączony. Platforma nie pobiera, nie przyjmuje, nie przechowuje, nie przekazuje ani nie zwraca czynszu, kaucji, opłat rezerwacyjnych ani innych środków uczestników i nie prowadzi escrow. Niektóre ekrany produktu opisują planowane opłaty startowe: jednorazowe 49 zł od zaakceptowanego nowego najemcy oraz 49 zł za każdy aktywny miesiąc najmu po stronie wynajmującego. Te kwoty nie są żądaniem ani upoważnieniem do zapłaty przez Relok8, dopóki checkout jest wyłączony. Przed uruchomieniem płatnych usług operator musi podać tożsamość strony umowy, łączną cenę i właściwe podatki, dostawcę płatnej usługi, czas trwania, zasady rezygnacji i reklamacji, informacje o ustawowym odstąpieniu, jeśli przysługuje, oraz wymaganą zgodę na płatności cykliczne. Sam projekt regulaminu nie upoważnia do płatności cyklicznej.',
    },
    {
      title: '9. Relok8 OS, Property DNA i usługi dla deweloperów',
      body: 'Relok8 OS może umożliwiać uprawnionym uczestnikom porządkowanie dokumentów najmu, zgłoszeń serwisowych, harmonogramów zgłoszonych opłat i etapów przekazania. Property DNA to projekt rozdzielenia trwałych informacji o nieruchomości od prywatnych danych dotyczących konkretnego najmu; dostępność i zakres weryfikacji trzeba rzetelnie opisać w interfejsie. Zapis w księdze jest zapisem informacji, a nie dowodem zapłaty. Checkout online, escrow, regulowane usługi płatnicze i automatyczne wypłaty są wyłączone. Klucze API, webhooki i integracje wymagają odrębnego regulaminu dla deweloperów i zasad bezpieczeństwa przed użyciem produkcyjnym.',
    },
    {
      title: '10. Zakazane działania i zgłaszanie treści',
      body: 'Nie publikuj treści niezgodnych z prawem, oszukańczych, dyskryminujących, wprowadzających w błąd, naruszających prawa, zagrażających ani naruszających prywatność; nie ogłaszaj lokalu bez uprawnienia; nie omijaj zabezpieczeń; nie pobieraj ani nie wykorzystuj bezprawnie danych osobowych; nie nękaj, nie oszukuj i nie wykluczaj ludzi bezprawnie. Podejrzenie nielegalnej treści lub problem z ogłoszeniem zgłoś przez formularz w produkcie albo na info@relok8.online, podając lokalizację treści, powód zgłoszenia i dostępne informacje potwierdzające. Zgodnie z prawem kanał zgłoszeniowy musi być dostępny także bez konta. Operator musi podawać wymagane prawem uzasadnienie decyzji moderacyjnych i drogę ich weryfikacji.',
    },
    {
      title: '11. Prywatność i dane osobowe',
      body: 'Odrębna Polityka prywatności opisuje przetwarzanie danych osobowych i prawa użytkowników. Obecna polityka nie wskazuje rzeczywistego administratora danych; trzeba ją uzupełnić i sprawdzić przed gromadzeniem danych konta. Ostateczna informacja musi określać tożsamość administratora, cele, podstawy prawne, odbiorców, okres przechowywania i prawa. Regulamin nie zastępuje wymaganej informacji o prywatności ani nie stanowi zgody na opcjonalne przetwarzanie.',
    },
    {
      title: '12. Reklamacje, prawa konsumenta i zgodność usług',
      body: 'W sprawie problemu z usługą możesz skontaktować się z operatorem pod info@relok8.online; ostateczny regulamin musi także zawierać adres pocztowy lub adres działalności operatora oraz skuteczny sposób kontaktu. W reklamacji opisz konto lub ogłoszenie i problem. Ten projekt nie ogranicza bezwzględnie obowiązujących praw konsumenta, w tym ustawowych praw dotyczących płatnych usług cyfrowych, odstąpienia od umów na odległość, jeśli ma zastosowanie, ani środków prawnych z tytułu niezgodności usługi z umową. Przed zaoferowaniem płatnej umowy konsumenckiej operator musi przekazać wymagane informacje przedumowne oraz właściwe pouczenia i formularz odstąpienia. Spory konsumenckie podlegają obowiązkowym procedurom i właściwości sądów wynikającym z prawa.',
    },
    {
      title: '13. Zawieszenie, zamknięcie konta i zmiany regulaminu',
      body: 'Operator może zawiesić lub zakończyć dostęp wyłącznie na zgodnej z prawem i proporcjonalnej podstawie; musi przekazać użytkownikowi wymagane prawem powiadomienie, uzasadnienie i drogę weryfikacji decyzji. Użytkownik powinien móc zaprzestać korzystania z usługi i zażądać zamknięcia konta w jasno opisany sposób; usunięcie podlega obowiązkom przechowywania wynikającym z prawa i Polityce prywatności. Istotne zmiany regulaminu należy zakomunikować przed ich wejściem w życie, podać przyczynę i nie odbierać nabytych już praw. Użytkownik, który nie akceptuje istotnej zmiany, zachowuje możliwość zakończenia umowy wymaganą prawem.',
    },
    {
      title: '14. Odpowiedzialność, prawo właściwe i kontakt',
      body: 'Ostateczny regulamin nie może wyłączać ani ograniczać odpowiedzialności lub praw konsumenta tam, gdzie prawo tego zabrania. Dla usługi planuje się prawo polskie, bez odbierania konsumentowi bezwzględnie obowiązującej ochrony w kraju zamieszkania ani zmieniania przepisów o właściwości sądów. Ostateczna wersja musi zawierać firmę i formę prawną operatora, pełny adres, nazwę właściwego rejestru i numer, NIP/VAT, jeżeli dotyczy, numer telefonu, działający adres e-mail, datę wejścia w życie i adres reklamacyjny. Uzupełnij te dane z potwierdzonych dokumentów; nie zgaduj ich i nie używaj planowanej nazwy spółki.',
    },
  ],
};

export function TermsOfServiceDraft({ locale = 'en' }: { locale?: SupportedLocale }) {
  const pl = locale === 'pl';
  return (
    <div className="space-y-5">
      <section role="note" aria-labelledby="terms-draft-title" className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-4 sm:p-5 text-amber-950">
        <h2 id="terms-draft-title" className="text-base font-extrabold">
          {pl ? 'PROJEKT PRZEDPREMIEROWY — OPERATOR NIEZIDENTYFIKOWANY' : 'PRE-LAUNCH DRAFT — OPERATOR NOT IDENTIFIED'}
        </h2>
        <p className="mt-2 text-sm leading-relaxed">
          {pl
            ? 'Właściciel produktu potwierdził, że operator nie został jeszcze zarejestrowany. Ten dokument nie jest gotowy do publikacji ani akceptacji przez użytkowników. Przed użyciem należy wskazać rzeczywistego operatora, uzupełnić jego zweryfikowane dane i uzyskać przegląd polskiego prawnika specjalizującego się w ochronie konsumentów, marketplace i usługach cyfrowych.'
            : 'The product owner confirmed that the operator has not yet been registered. This document is not ready to publish or accept from users. Before use, identify the actual operator, fill in verified operator details, and have a Polish lawyer experienced in consumer, marketplace, and digital-services law review it.'}
        </p>
        <p className="mt-2 text-xs font-semibold">
          {pl
            ? 'Do uzupełnienia: firma i forma prawna · pełny adres · CEIDG/KRS i numer, jeśli dotyczy · NIP/VAT, jeśli dotyczy · telefon · skuteczny e-mail · adres reklamacyjny · data wejścia w życie.'
            : 'Required before publication: legal name and form · full address · CEIDG/KRS and number, if applicable · NIP/VAT, if applicable · telephone · working email · complaint address · effective date.'}
        </p>
      </section>
      <div className="space-y-5">
        {sections[pl ? 'pl' : 'en'].map((section) => (
          <section key={section.title} className="space-y-1.5">
            <h2 className="text-base font-bold text-slate-900">{section.title}</h2>
            <p>{section.body}</p>
            {section.title.startsWith('11.') && (
              <a href={`${pl ? '/pl' : ''}/legal/privacy`} className="inline-flex min-h-10 items-center text-sm font-semibold text-indigo-700 underline underline-offset-2">
                {pl ? 'Otwórz Politykę prywatności' : 'Read the Privacy Policy'}
              </a>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
