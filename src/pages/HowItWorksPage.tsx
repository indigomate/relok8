import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ClipboardCheck, FileText, Home, KeyRound, MapPin, MessageCircle, ShieldCheck, UserRound } from 'lucide-react';
import type { SupportedLocale } from '../utils/formatters';
import { navigateTo } from '../utils/router';

type JourneyKey = 'find' | 'leave' | 'landlord';
type JourneyStep = { title: string; detail: string; cue: string; icon: typeof Home };

interface HowItWorksPageProps {
  onBack: () => void;
  onOpenLeaveYourLease: () => void;
  onOpenBrowse: () => void;
  locale?: SupportedLocale;
}

export const HowItWorksPage = ({ onBack, onOpenLeaveYourLease, onOpenBrowse, locale = 'en' }: HowItWorksPageProps) => {
  const pl = locale === 'pl';
  const say = (en: string, po: string) => pl ? po : en;
  const [path, setPath] = useState<JourneyKey>('find');
  const [stepIndex, setStepIndex] = useState(0);

  const journeys: Record<JourneyKey, { label: string; description: string; action: string; run: () => void; steps: JourneyStep[]; guardrail: string }> = {
    find: {
      label: say('I need a place', 'Szukam mieszkania'),
      description: say('Compare the details, talk to the current tenant, then ask the landlord to approve the handover.', 'Porównaj szczegóły, porozmawiaj z obecnym najemcą, a potem poproś właściciela o zgodę na przekazanie najmu.'),
      action: say('Browse available places', 'Przeglądaj lokale'),
      run: onOpenBrowse,
      guardrail: say('A listing or application approval is not a signed lease. Confirm the agreement and payment arrangements directly with the people involved.', 'Ogłoszenie ani zatwierdzenie wniosku nie są podpisaną umową najmu. Potwierdź umowę i rozliczenia bezpośrednio z zaangażowanymi osobami.'),
      steps: [
        { title: say('Compare a place', 'Porównaj lokal'), detail: say('Check the full monthly cost, deposit, dates, room details and what the listing says about address registration.', 'Sprawdź pełny koszt miesięczny, kaucję, daty, szczegóły lokalu i informacje o meldunku.'), cue: say('You can browse without creating an account.', 'Możesz przeglądać bez tworzenia konta.'), icon: MapPin },
        { title: say('Message and arrange a viewing', 'Napisz i umów oglądanie'), detail: say('Ask the current tenant questions, arrange a viewing and confirm which terms still need the landlord’s agreement.', 'Zapytaj obecnego najemcę, umów oglądanie i ustal, które warunki wymagają jeszcze zgody właściciela.'), cue: say('Meet and verify the place before sending money.', 'Obejrzyj i sprawdź lokal przed wysłaniem pieniędzy.'), icon: MessageCircle },
        { title: say('Request the landlord’s decision', 'Poproś właściciela o decyzję'), detail: say('Send a takeover request in Relok8 and follow the response in My Place. The landlord decides whether to approve you.', 'Wyślij wniosek o przejęcie najmu i śledź odpowiedź w Moim miejscu. Właściciel decyduje, czy Cię zaakceptować.'), cue: say('Approval records a decision. Relok8 checkout is currently disabled.', 'Akceptacja zapisuje decyzję. Płatności Relok8 są obecnie wyłączone.'), icon: ShieldCheck },
        { title: say('Sign and complete the handover', 'Podpisz umowę i zakończ przekazanie'), detail: say('Confirm the required agreement with the landlord. Arrange any deposit directly, inspect the home together, then record documents, deposit arrangements and keys in order.', 'Potwierdź wymaganą umowę z właścicielem. Ustalcie kaucję bezpośrednio, wspólnie sprawdźcie lokal, a następnie potwierdźcie kolejno dokumenty, kaucję i klucze.'), cue: say('My Place shows which participant still needs to confirm each stage.', 'Moje miejsce pokazuje, kto powinien potwierdzić kolejny etap.'), icon: KeyRound },
      ],
    },
    leave: {
      label: say('I need to leave my lease', 'Chcę przekazać najem'),
      description: say('Create a clear listing, connect your landlord and coordinate each handover step in one place.', 'Przygotuj czytelne ogłoszenie, połącz właściciela i koordynuj kolejne etapy przekazania w jednym miejscu.'),
      action: say('Start a listing', 'Utwórz ogłoszenie'),
      run: onOpenLeaveYourLease,
      guardrail: say('Publishing does not mean the landlord has approved the advert, the replacement tenant or a lease transfer.', 'Publikacja nie oznacza, że właściciel zatwierdził ogłoszenie, nowego najemcę lub przeniesienie praw z umowy.'),
      steps: [
        { title: say('Prepare your listing', 'Przygotuj ogłoszenie'), detail: say('Add the location, room details, total costs, dates and photos. Your draft is saved on this device while you work.', 'Dodaj lokalizację, szczegóły lokalu, koszty, daty i zdjęcia. W trakcie pracy szkic zapisuje się na tym urządzeniu.'), cue: say('Use amounts and dates from your current agreement.', 'Podaj kwoty i daty zgodne z aktualną umową.'), icon: Home },
        { title: say('Publish and invite your landlord', 'Opublikuj i zaproś właściciela'), detail: say('Review the listing, sign in to publish, then invite the landlord using their email. They join through a secure link.', 'Sprawdź ogłoszenie, zaloguj się, aby je opublikować, a następnie zaproś właściciela na jego adres e-mail. Dołączy przez bezpieczny link.'), cue: say('The landlord must separately confirm permission to advertise.', 'Właściciel musi osobno potwierdzić zgodę na publikację ogłoszenia.'), icon: UserRound },
        { title: say('Talk with interested renters', 'Porozmawiaj z zainteresowanymi'), detail: say('Answer messages, arrange viewings and share relevant lease requirements. The landlord reviews each takeover request.', 'Odpowiadaj na wiadomości, umawiaj oglądanie i podaj ważne warunki umowy. Właściciel rozpatruje każdy wniosek osobno.'), cue: say('Permission to advertise and approval of a person are separate decisions.', 'Zgoda na ogłoszenie i akceptacja konkretnej osoby to odrębne decyzje.'), icon: MessageCircle },
        { title: say('Coordinate the handover', 'Koordynuj przekazanie'), detail: say('After the landlord agrees to the replacement, confirm the signed agreement, deposit arrangements, inspection and keys with the other participants.', 'Po zgodzie właściciela potwierdźcie wspólnie podpisaną umowę, rozliczenie kaucji, oględziny i przekazanie kluczy.'), cue: say('Rent and deposits are arranged directly; Relok8 does not hold these funds.', 'Czynsz i kaucję rozliczacie bezpośrednio; Relok8 nie przechowuje tych środków.'), icon: ClipboardCheck },
      ],
    },
    landlord: {
      label: say('I am the landlord', 'Jestem właścicielem'),
      description: say('Review an invitation, make two separate decisions and follow the handover with both tenants.', 'Sprawdź zaproszenie, podejmij dwie osobne decyzje i śledź przekazanie razem z obojgiem najemców.'),
      action: say('Open My Place', 'Otwórz Moje miejsce'),
      run: () => navigateTo(pl ? '/pl/place' : '/place'),
      guardrail: say('Accept an invitation only for a property you own or manage. Approval in Relok8 records your decision; it does not sign the lease for you.', 'Przyjmij zaproszenie wyłącznie w sprawie lokalu, którego jesteś właścicielem lub którym zarządzasz. Akceptacja w Relok8 zapisuje decyzję, ale nie podpisuje za Ciebie umowy.'),
      steps: [
        { title: say('Accept the secure invitation', 'Przyjmij bezpieczne zaproszenie'), detail: say('Open the invitation sent to your email and sign in using that same verified address. If it has expired, ask the listing author to send a new one.', 'Otwórz zaproszenie wysłane e-mailem i zaloguj się tym samym zweryfikowanym adresem. Jeśli link wygasł, poproś autora ogłoszenia o nowe zaproszenie.'), cue: say('The invitation connects you to the property workspace.', 'Zaproszenie łączy Cię z panelem lokalu.'), icon: UserRound },
        { title: say('Confirm advertising permission', 'Potwierdź zgodę na ogłoszenie'), detail: say('Check the listing details and confirm whether the current tenant may advertise the place for a replacement.', 'Sprawdź dane ogłoszenia i zdecyduj, czy obecny najemca może szukać następcy.'), cue: say('This does not approve any applicant.', 'Ta zgoda nie akceptuje żadnego kandydata.'), icon: ShieldCheck },
        { title: say('Review each renter request', 'Rozpatrz każdy wniosek'), detail: say('Review the person and proposed dates, ask questions and record your decision on the individual application.', 'Sprawdź osobę i proponowane daty, zadaj pytania i zapisz decyzję przy danym wniosku.'), cue: say('Only you can approve or decline a candidate.', 'Tylko Ty możesz zaakceptować lub odrzucić kandydata.'), icon: ClipboardCheck },
        { title: say('Confirm the handover together', 'Wspólnie potwierdźcie przekazanie'), detail: say('Agree the contract and deposit arrangements directly with both tenants. Then confirm documents, deposit arrangements, inspection and keys in My Place.', 'Ustal bezpośrednio z obojgiem najemców umowę i kaucję. Następnie potwierdźcie w Moim miejscu dokumenty, kaucję, oględziny i klucze.'), cue: say('The checklist shows whose confirmation is still needed.', 'Lista pokazuje, czyjej zgody jeszcze brakuje.'), icon: KeyRound },
      ],
    },
  };

  const journey = journeys[path];
  const active = journey.steps[stepIndex];
  const ActiveIcon = active.icon;
  const progress = ((stepIndex + 1) / journey.steps.length) * 100;

  const selectPath = (next: JourneyKey) => {
    setPath(next);
    setStepIndex(0);
  };

  return (
    <main className="r8-motion-page r8-journey-page min-h-screen bg-slate-50 text-slate-900 pb-32">
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10 space-y-8">
        <button type="button" onClick={onBack} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-slate-600 hover:bg-white hover:text-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600">
          <ArrowLeft size={17} aria-hidden="true" />{say('Back to Explore', 'Wróć do przeglądania')}
        </button>

        <header className="r8-journey-hero space-y-4" data-motion-reveal>
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white px-3 py-1.5 text-xs font-bold tracking-wide text-indigo-800 shadow-sm">
            <MapPin size={14} aria-hidden="true" />{say('CURRENT MARKET · POLAND · PLN', 'AKTUALNY RYNEK · POLSKA · PLN')}
          </div>
          <p className="text-xs font-bold uppercase tracking-[.18em] text-indigo-700">{say('A simple, shared process', 'Prosty proces dla wszystkich')}</p>
          <h1 className="max-w-3xl text-3xl font-bold tracking-tight text-slate-950 sm:text-5xl">{say('Your next move, made clear.', 'Kolejny krok. Jasne zasady.')}</h1>
          <p className="max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">{say('Choose what you are here to do. We’ll show you what happens next, who acts and what Relok8 records.', 'Wybierz, co chcesz zrobić. Pokażemy Ci kolejny krok, osobę odpowiedzialną i informacje zapisywane w Relok8.')}</p>
        </header>

        <section className="r8-journey-selector" aria-labelledby="journey-selector-title" data-motion-reveal>
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-[.14em] text-slate-500">{say('Start with your goal', 'Zacznij od swojego celu')}</p>
              <h2 id="journey-selector-title" className="mt-1 text-xl font-bold text-slate-950">{say('What brings you to Relok8?', 'Czego szukasz w Relok8?')}</h2>
            </div>
            <span className="text-xs font-medium text-slate-500">{say('You can switch paths anytime', 'Możesz zmienić ścieżkę w dowolnej chwili')}</span>
          </div>
          <div className="grid gap-2 sm:grid-cols-3" role="group" aria-label={say('Choose your journey', 'Wybierz swoją ścieżkę')}>
            {(Object.keys(journeys) as JourneyKey[]).map((key) => {
              const selected = path === key;
              const Icon = key === 'find' ? Home : key === 'leave' ? ArrowRight : ShieldCheck;
              return (
                <button key={key} type="button" aria-pressed={selected} onClick={() => selectPath(key)} className={`r8-journey-choice ${selected ? 'is-selected' : ''}`}>
                  <span className="r8-journey-choice-icon"><Icon size={18} aria-hidden="true" /></span>
                  <span className="min-w-0 flex-1 text-left"><span className="block text-sm font-bold">{journeys[key].label}</span><span className="mt-0.5 block text-xs text-slate-500">{key === 'find' ? say('Browse and apply', 'Przeglądaj i złóż wniosek') : key === 'leave' ? say('List and coordinate', 'Opublikuj i koordynuj') : say('Review and approve', 'Sprawdzaj i zatwierdzaj')}</span></span>
                  {selected && <Check size={17} className="text-indigo-700" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </section>

        <section className="r8-journey-workspace" aria-labelledby="journey-title" data-motion-reveal>
          <div className="r8-journey-progress-head">
            <div>
              <p className="text-xs font-bold uppercase tracking-[.14em] text-indigo-700">{say('Your route', 'Twoja ścieżka')}</p>
              <h2 id="journey-title" className="mt-1 text-xl font-bold text-slate-950 sm:text-2xl">{journey.label}</h2>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-600">{journey.description}</p>
            </div>
            <div className="shrink-0 rounded-xl bg-white px-3 py-2 text-right shadow-sm ring-1 ring-slate-200/80" aria-live="polite">
              <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">{say('Step', 'Krok')}</span>
              <strong className="text-lg tabular-nums text-slate-950">{stepIndex + 1}<span className="text-sm font-medium text-slate-400"> / {journey.steps.length}</span></strong>
            </div>
          </div>
          <div className="r8-journey-progress-track" role="progressbar" aria-label={say('Journey progress', 'Postęp ścieżki')} aria-valuemin={0} aria-valuemax={journey.steps.length} aria-valuenow={stepIndex + 1}>
            <span style={{ width: `${progress}%` }} />
          </div>

          <div className="grid gap-5 lg:grid-cols-[minmax(0,.86fr)_minmax(0,1.14fr)]">
            <ol className="r8-journey-step-list" aria-label={say('Journey steps', 'Etapy ścieżki')}>
              {journey.steps.map((item, index) => {
                const Icon = item.icon;
                const current = index === stepIndex;
                const passed = index < stepIndex;
                return (
                  <li key={item.title}>
                    <button type="button" aria-current={current ? 'step' : undefined} onClick={() => setStepIndex(index)} className={`r8-journey-step ${current ? 'is-current' : ''} ${passed ? 'is-passed' : ''}`}>
                      <span className="r8-journey-step-number">{passed ? <Check size={15} aria-hidden="true" /> : index + 1}</span>
                      <span className="min-w-0 flex-1 text-left"><span className="block text-sm font-bold">{item.title}</span><span className="mt-0.5 block text-xs text-slate-500">{index === stepIndex ? say('You are here', 'Jesteś tutaj') : passed ? say('Earlier in this guide', 'Wcześniejszy etap') : say('Coming next', 'Następny etap')}</span></span>
                      <Icon size={17} className="shrink-0 text-slate-400" aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ol>

            <article key={`${path}-${stepIndex}`} className="r8-journey-step-detail" aria-live="polite">
              <div className="r8-journey-detail-icon"><ActiveIcon size={22} aria-hidden="true" /></div>
              <p className="text-xs font-bold uppercase tracking-[.14em] text-indigo-700">{say('Step', 'Krok')} {stepIndex + 1}</p>
              <h3 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">{active.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">{active.detail}</p>
              <div className="r8-journey-cue"><ShieldCheck size={17} aria-hidden="true" /><p>{active.cue}</p></div>
              <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-6">
                <button type="button" disabled={stepIndex === 0} onClick={() => setStepIndex((current) => Math.max(0, current - 1))} className="r8-journey-back disabled:invisible">{say('Previous', 'Wstecz')}</button>
                {stepIndex < journey.steps.length - 1 ? (
                  <button type="button" onClick={() => setStepIndex((current) => Math.min(journey.steps.length - 1, current + 1))} className="r8-journey-next">{say('Next step', 'Następny krok')}<ArrowRight size={16} aria-hidden="true" /></button>
                ) : (
                  <button type="button" onClick={journey.run} className="r8-journey-next">{journey.action}<ArrowRight size={16} aria-hidden="true" /></button>
                )}
              </div>
            </article>
          </div>
        </section>

        <aside className="r8-journey-boundary" data-motion-reveal>
          <div className="r8-journey-boundary-icon"><FileText size={18} aria-hidden="true" /></div>
          <div className="space-y-1"><h2 className="text-sm font-bold">{say('Clear roles. Clear records.', 'Jasne role. Czytelny przebieg.')}</h2><p className="text-xs leading-relaxed text-slate-600">{journey.guardrail} {say('Relok8 currently supports the Poland market (PLN). Local tenancy rules and required documents differ by country; new markets should use guidance prepared for that market.', 'Relok8 obsługuje obecnie rynek polski (PLN). Zasady najmu i wymagane dokumenty różnią się w zależności od kraju; nowe rynki powinny mieć własne, lokalne wskazówki.')}</p></div>
        </aside>
      </div>
    </main>
  );
};

