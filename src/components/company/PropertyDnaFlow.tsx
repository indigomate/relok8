import React, { useRef } from 'react';
import { Home, Layers, Lock } from 'lucide-react';
import { useInView } from 'motion/react';
import { AnimatedBeam } from './ui/AnimatedBeam';

/** Visualizes canonical unit facts, not access to personal tenancy records. */
export function PropertyDnaFlow({ locale }: { locale: 'en' | 'pl' }) {
  const pl = locale === 'pl';
  const container = useRef<HTMLDivElement>(null);
  const origin = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLDivElement>(null);
  const second = useRef<HTMLDivElement>(null);
  const inView = useInView(container, { once: true, amount: .35 });

  return (
    <div ref={container} className="company-dna-story-visual r8-dna-flow">
      <div ref={origin} className="company-dna-node company-dna-home"><Home aria-hidden="true" /><span>{pl ? 'Trwały profil lokalu' : 'Persistent home record'}</span><small>{pl ? 'Wspólne fakty o lokalu' : 'Shared home facts'}</small></div>
      <div className="r8-dna-flow-space" aria-hidden="true"><span /><span /></div>
      <div className="company-dna-tenancies">
        <div ref={first}><Lock aria-hidden="true" /><span>{pl ? 'Najem 01' : 'Tenancy 01'}</span><small>{pl ? 'Prywatne dane' : 'Private records'}</small></div>
        <div ref={second}><Lock aria-hidden="true" /><span>{pl ? 'Najem 02' : 'Tenancy 02'}</span><small>{pl ? 'Osobna przestrzeń' : 'Separate workspace'}</small></div>
      </div>
      <div className="company-dna-caption"><Layers aria-hidden="true" />{pl ? 'Property DNA · model koncepcyjny' : 'Property DNA · conceptual model'}</div>
      {inView && <>
        <AnimatedBeam containerRef={container} fromRef={origin} toRef={first} pathColor="#9ca9cc" pathOpacity={.65} pathWidth={1.5} gradientStartColor="#818cf8" gradientStopColor="#e0e7ff" duration={1.8} repeat={1} repeatDelay={.4} />
        <AnimatedBeam containerRef={container} fromRef={origin} toRef={second} pathColor="#9ca9cc" pathOpacity={.65} pathWidth={1.5} gradientStartColor="#a78bfa" gradientStopColor="#e0e7ff" duration={1.8} delay={.2} repeat={1} repeatDelay={.4} />
      </>}
    </div>
  );
}
