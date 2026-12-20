import type { SupportedLocale } from '../utils/formatters';
import { WorkflowStepper } from './WorkflowStepper';

const stages = [
  { title: { en: 'Compare a place', pl: 'Porównaj lokal' }, hint: { en: 'Costs, dates, details', pl: 'Koszty, daty, szczegóły' } },
  { title: { en: 'Message & view', pl: 'Napisz i obejrzyj' }, hint: { en: 'Talk to the current tenant', pl: 'Porozmawiaj z najemcą' } },
  { title: { en: 'Get landlord approval', pl: 'Uzyskaj zgodę właściciela' }, hint: { en: 'The landlord decides', pl: 'Decyduje właściciel' } },
  { title: { en: 'Sign & hand over', pl: 'Podpisz i przekaż' }, hint: { en: 'Documents, deposit, keys', pl: 'Umowa, kaucja, klucze' } },
];

export function JourneyRoadmap({ locale = 'en', activeStep = 0, compact = false, heading }: { locale?: SupportedLocale; activeStep?: number; compact?: boolean; heading?: string }) {
  const pl = locale === 'pl';
  // This is essential guidance, so it must remain visible even when a user
  // jumps past the section before an optional reveal animation can run.
  return (
    <section className={`r8-roadmap ${compact ? 'is-compact' : ''}`} aria-label={pl ? 'Etapy przejęcia najmu' : 'Lease takeover steps'}>
      {heading && <h2 className="r8-roadmap-heading">{heading}</h2>}
      <WorkflowStepper
        label={pl ? 'Etapy przejęcia najmu' : 'Lease takeover steps'}
        steps={stages.map(({ title, hint }) => ({ title: pl ? title.pl : title.en, description: pl ? hint.pl : hint.en }))}
        activeStep={activeStep}
        compact={compact}
      />
    </section>
  );
}
