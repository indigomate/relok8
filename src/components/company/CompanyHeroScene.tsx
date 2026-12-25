import React, { useLayoutEffect, useRef } from 'react';
import { Building2, Mail, ShieldCheck } from 'lucide-react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { CompanyLocale } from './CompanyPageSystem';
import type { RouteType } from '../../utils/router';
import './company-hero.css';

gsap.registerPlugin(ScrollTrigger);

const sceneName = (route: RouteType) => route.replace(/^company-/, '');

/**
 * A quiet, shared stage for company heroes. The product demo remains the
 * content; this layer supplies the same architectural frame and intro rhythm
 * across every product page without adding another dashboard or chat surface.
 */
export function CompanyHeroScene({ route, children }: { route: RouteType; children: React.ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const name = sceneName(route);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const context = gsap.context(() => {
      const frame = root.querySelector('[data-hero-frame]');
      const signal = root.querySelector('[data-hero-signal]');
      const ambient = root.querySelector('[data-hero-ambient]');
      if (!frame) return;

      const intro = gsap.timeline({ defaults: { ease: 'power3.out' } });
      intro.fromTo(frame, { autoAlpha: 0, y: 22, scale: 0.985 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.78 });
      if (signal) intro.fromTo(signal, { autoAlpha: 0, scaleX: 0 }, { autoAlpha: 1, scaleX: 1, duration: 0.52 }, '-=0.34');
      if (ambient) {
        gsap.to(ambient, { opacity: 0.72, scale: 1.06, duration: 5.5, ease: 'sine.inOut', repeat: -1, yoyo: true });
        gsap.to(ambient, {
          yPercent: -14,
          ease: 'none',
          scrollTrigger: { trigger: root, start: 'top bottom', end: 'bottom top', scrub: true },
        });
      }
    }, root);

    return () => context.revert();
  }, []);

  return (
    <div ref={rootRef} className={`r8-hero-scene r8-hero-scene--${name}`} data-hero-scene={name}>
      <span className="r8-hero-scene-ambient" data-hero-ambient aria-hidden="true" />
      <span className="r8-hero-orbit r8-hero-orbit--a" aria-hidden="true" />
      <span className="r8-hero-orbit r8-hero-orbit--b" aria-hidden="true" />
      <span className="r8-hero-scene-signal" data-hero-signal aria-hidden="true" />
      <div className="r8-hero-scene-frame" data-hero-frame>
        <span className="r8-hero-frame-corner r8-hero-frame-corner--tl" aria-hidden="true" />
        <span className="r8-hero-frame-corner r8-hero-frame-corner--br" aria-hidden="true" />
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
