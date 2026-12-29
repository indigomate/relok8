import { ArrowRight, BookOpen, Calculator, CircleHelp, FileSignature, Files, MapPin, MessageCircle, ShieldCheck } from 'lucide-react';
import type { SupportedLocale } from '../utils/formatters';
import { navigateTo } from '../utils/router';
import { openSection } from './TenantWorkspaceShell';

type Props = { locale: SupportedLocale; section: 'transfer' | 'services'; owner: boolean; title?: string; dates: string[][] };

export function TenantResources({ locale, section, owner, title, dates }: Props) {
  const say = (en: string, po: string) => locale === 'pl' ? po : en;
  const visit = (path: string) => navigateTo((locale === 'pl' ? '/pl' : '') + path, { from: 'place', workspace: 'tenant', returnTab: section });
  const transfer = section === 'transfer';
  const actions = transfer ? [
    { icon: MessageCircle, label: say('Messages', 'Wiadomości'),
      note: owner ? say('Review applications and confirm the handover in the conversation.', 'Sprawdź wnioski i potwierdź przekazanie w rozmowie.') :
        say('Review agreements and handover conversations.', 'Sprawdź ustalenia i rozmowy dotyczące przekazania.'),
      run: () => openSection(locale, 'messages') },
    { icon: FileSignature, label: say('Transfer agreement', 'Umowa cesji'), note: say('Prepare a draft for everyone to review.', 'Przygotuj projekt dla wszystkich stron.'), run: () => visit('/cesja-template') },
    { icon: Files, label: say('Handover documents', 'Dokumenty przekazania'), note: say('Keep the signed agreement and inventory together.', 'Zachowaj umowę i spis wyposażenia w jednym miejscu.'), run: () => openSection(locale, 'documents') },
  ] : [
    { icon: Calculator, label: say('Savings calculator', 'Kalkulator oszczędności'), note: say('Compare the costs of moving.', 'Porównaj koszty przeprowadzki.'), run: () => visit('/savings-calculator') },
    { icon: MapPin, label: say('Address registration', 'Meldunek'), note: say('Check what you need for meldunek in Poland.', 'Sprawdź dokumenty potrzebne do meldunku.'), run: () => visit('/meldunek-guide') },
    { icon: ShieldCheck, label: say('Rental safety', 'Bezpieczny najem'), note: say('Know what to check before you sign.', 'Co sprawdzić przed podpisaniem umowy.'), run: () => visit('/safety-guide') },
    { icon: BookOpen, label: say('Move & transfer', 'Przeprowadzka i cesja'), note: say('Prepare a lease transfer and handover.', 'Przygotuj cesję i przekazanie mieszkania.'), run: () => openSection(locale, 'transfer') },
    { icon: CircleHelp, label: say('Help centre', 'Centrum pomocy'), note: say('Get help with your home or account.', 'Uzyskaj pomoc dotyczącą lokalu lub konta.'), run: () => visit('/help') },
  ];
  return <section className="tp-resources">
    <h1>{transfer ? say('Move & transfer', 'Przeprowadzka i cesja') : say('Services', 'Usługi')}</h1>
    {transfer && <div className="tp-timeline">
      <h2>{title}</h2>
      <dl>{dates.map(([label, date]) => <div key={label}><dt>{label}</dt><dd>{date}</dd></div>)}</dl>
    </div>}
    <div className="tp-links">
      {actions.map(({ icon: Icon, label, note, run }) => <button key={label} onClick={run}>
        <span><Icon aria-hidden="true"/></span><span><strong>{label}</strong><small>{note}</small></span><ArrowRight size={18} aria-hidden="true"/>
      </button>)}
    </div>
  </section>;
}
