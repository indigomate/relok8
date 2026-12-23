import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Building2, FileCheck2, KeyRound, Layers, Search, ShieldCheck } from 'lucide-react';

const phases = [
  { icon: Search, en: 'Discover', pl: 'Odkryj', domain: 'relok8.online', enTitle: 'A home, ready to find.', plTitle: 'Mieszkanie, które możesz znaleźć.', enDetail: 'One listing with property details and a clear next step.', plDetail: 'Jedna oferta z informacjami o lokalu i jasnym kolejnym krokiem.' },
  { icon: FileCheck2, en: 'Operate', pl: 'Zarządzaj', domain: 'relok8.io', enTitle: 'A workspace for the tenancy.', plTitle: 'Przestrzeń dla Twojego najmu.', enDetail: 'Documents, maintenance and role-based access stay with the tenancy.', plDetail: 'Dokumenty, usterki i dostęp według roli pozostają przypisane do najmu.' },
  { icon: KeyRound, en: 'Hand over', pl: 'Przekaż', domain: 'Property DNA', enTitle: 'The next tenancy starts with context.', plTitle: 'Kolejny najem zaczyna się z kontekstem.', enDetail: 'With landlord approval, property facts carry forward. Personal records remain separate.', plDetail: 'Za zgodą właściciela fakty o lokalu przechodzą dalej. Dane osobowe pozostają oddzielone.' },
] as const;

/** Public, illustrative preview. Never renders a real tenancy or personal data. */
export function PropertyExperience({ locale }: { locale: 'en' | 'pl' }) {
  const pl = locale === 'pl';
  const [active, setActive] = useState(0);
  const reduce = useReducedMotion();
  const phase = phases[active];

  return (
    <div className="r8-property-experience" aria-label={pl ? 'Interaktywny model cyklu najmu' : 'Interactive property lifecycle model'}>
      <div className="r8-property-photo">
        <img src="/images/listing_krakow_loft_1790621454348.jpg" alt={pl ? 'Ciepłe wnętrze mieszkania z ceglaną ścianą i dużym oknem' : 'Warm apartment interior with a brick wall and large window'} width={1200} height={896} fetchPriority="high" />
        <div className="r8-property-photo-shade" aria-hidden="true" />
        <div className="r8-property-photo-top">
          <span><Building2 size={16} strokeWidth={1.6} aria-hidden="true" /> Property DNA</span>
          <span className="r8-property-example">{pl ? 'Model koncepcyjny' : 'Concept preview'}</span>
        </div>
        <div className="r8-property-identity">
          <div className="r8-property-mark"><Layers size={24} strokeWidth={1.5} aria-hidden="true" /></div>
          <div><small>{pl ? 'Stały rekord nieruchomości' : 'Persistent property record'}</small><strong>{pl ? 'Jedno mieszkanie' : 'One home'}</strong></div>
          <ShieldCheck size={23} strokeWidth={1.5} aria-hidden="true" />
        </div>
      </div>
      <div className="r8-property-console">
        <div className="r8-property-phases" role="group" aria-label={pl ? 'Etap najmu' : 'Tenancy stage'}>
          {phases.map((step, index) => {
            const Icon = step.icon;
            return <button key={step.en} type="button" aria-pressed={active === index} onClick={() => setActive(index)}><Icon size={17} strokeWidth={1.65} aria-hidden="true" />{pl ? step.pl : step.en}</button>;
          })}
        </div>
        <div className="r8-property-phase-detail" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={active} initial={reduce ? false : { opacity: 0, y: 7 }} animate={{ opacity: 1, y: 0 }} exit={reduce ? { opacity: 1 } : { opacity: 0, y: -5 }} transition={{ duration: reduce ? 0 : .18, ease: [.22, 1, .36, 1] }}>
              <span className="r8-property-domain">{phase.domain}<ArrowRight size={13} strokeWidth={1.5} aria-hidden="true" /></span>
              <strong>{pl ? phase.plTitle : phase.enTitle}</strong>
              <p>{pl ? phase.plDetail : phase.enDetail}</p>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
