import { ClipboardCheck, Home, KeyRound, MessageCircle, ShieldCheck } from 'lucide-react';
import type { SupportedLocale } from '../utils/formatters';

const stages = [
  { icon: Home, title: { en: 'Compare a place', pl: 'Porównaj lokal' }, hint: { en: 'Costs, dates, details', pl: 'Koszty, daty, szczegóły' } },
  { icon: MessageCircle, title: { en: 'Message & view', pl: 'Napisz i obejrzyj' }, hint: { en: 'Talk to the current tenant', pl: 'Porozmawiaj z najemcą' } },
  { icon: ShieldCheck, title: { en: 'Get landlord approval', pl: 'Uzyskaj zgodę właściciela' }, hint: { en: 'The landlord decides', pl: 'Decyduje właściciel' } },
  { icon: ClipboardCheck, title: { en: 'Sign & hand over', pl: 'Podpisz i przekaż' }, hint: { en: 'Documents, deposit, keys', pl: 'Umowa, kaucja, klucze' } },
];

export function JourneyRoadmap({ locale = 'en', activeStep = 0, compact = false, heading }: { locale?: SupportedLocale; activeStep?: number; compact?: boolean; heading?: string }) {
  const pl = locale === 'pl';
  return (
    <section className={`r8-roadmap ${compact ? 'is-compact' : ''}`} aria-label={pl ? 'Etapy przejęcia najmu' : 'Lease takeover steps'} data-motion-reveal>
      {heading && <h2 className="r8-roadmap-heading">{heading}</h2>}
      <ol className="r8-roadmap-list">
        {stages.map(({ icon: Icon, title, hint }, index) => (
          <li key={title.en} className={index === activeStep ? 'is-active' : index < activeStep ? 'is-past' : ''} aria-current={index === activeStep ? 'step' : undefined}>
            <span className="r8-roadmap-marker">{index < activeStep ? <KeyRound size={14} aria-hidden="true" /> : <Icon size={15} aria-hidden="true" />}</span>
            <span className="r8-roadmap-copy"><strong>{pl ? title.pl : title.en}</strong><small>{pl ? hint.pl : hint.en}</small></span>
          </li>
        ))}
      </ol>
    </section>
  );
}

