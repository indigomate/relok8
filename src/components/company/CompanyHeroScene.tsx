import React, { useLayoutEffect, useRef } from 'react';
import { Building2, Mail, ShieldCheck } from 'lucide-react';
import { gsap } from 'gsap';
import type { CompanyLocale } from './CompanyPageSystem';
import type { RouteType } from '../../utils/router';
import './company-hero.css';

const sceneName = (route: RouteType) => route.replace(/^company-/, '');

/** A quiet reveal for each company's hero visual. */
export function CompanyHeroScene({ route, children }: { route: RouteType; children: React.ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const name = sceneName(route);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const context = gsap.context(() => {
      const frame = root.querySelector('[data-hero-frame]');
      if (!frame) return;
      gsap.fromTo(frame, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.85, ease: 'power3.out' });
    }, root);

    return () => context.revert();
  }, []);

  return (
    <div ref={rootRef} className={`r8-hero-scene r8-hero-scene--${name}`} data-hero-scene={name}>
      <div className="r8-hero-scene-frame" data-hero-frame>
        {children}
      </div>
    </div>
  );
}

/** A compact, human-readable contact visual for the final company tab. */
export function ContactHeroVisual({ locale }: { locale: CompanyLocale }) {
  const pl = locale === 'pl';
  return (
    <div className="r8-contact-hero-visual" aria-label={pl ? 'Kanały kontaktu Relok8' : 'Relok8 contact channels'}>
      <div className="r8-contact-hero-topline">
        <span className="r8-contact-hero-pulse" aria-hidden="true" />
        <strong>{pl ? 'Relok8 / kontakt' : 'Relok8 / contact'}</strong>
        <small>{pl ? 'Odpowiadamy osobiście' : 'A human reply'}</small>
      </div>
      <div className="r8-contact-hero-grid">
        <div className="r8-contact-hero-channel">
          <span className="r8-contact-hero-icon"><Mail size={18} strokeWidth={1.6} aria-hidden="true" /></span>
          <div><small>{pl ? 'Partnerstwa i pytania' : 'Partnerships & questions'}</small><strong>info@relok8.online</strong></div>
          <span className="r8-contact-hero-arrow" aria-hidden="true">↗</span>
        </div>
        <div className="r8-contact-hero-channel">
          <span className="r8-contact-hero-icon"><ShieldCheck size={18} strokeWidth={1.6} aria-hidden="true" /></span>
          <div><small>{pl ? 'Prywatność i dane' : 'Privacy & data'}</small><strong>privacy@relok8.online</strong></div>
          <span className="r8-contact-hero-arrow" aria-hidden="true">↗</span>
        </div>
      </div>
      <div className="r8-contact-hero-foot"><Building2 size={16} strokeWidth={1.6} aria-hidden="true" />{pl ? 'Najemcy, właściciele i partnerzy' : 'Renters, landlords, and partners'}</div>
    </div>
  );
}
