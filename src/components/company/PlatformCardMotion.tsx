import type { RefObject } from 'react';
import { useGSAP } from '@gsap/react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(useGSAP, ScrollTrigger);

// Keep the product links and copy visible and usable while the motion chunk loads.
export default function PlatformCardMotion({ grid }: { grid: RefObject<HTMLDivElement | null> }) {
  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add('(prefers-reduced-motion: no-preference)', () => {
        grid.current?.querySelectorAll('.r8-tile-art').forEach((art) => {
          // Do not replay an entrance if the visitor has already scrolled to a card.
          if (art.getBoundingClientRect().top < window.innerHeight * 0.9) return;
          const timeline = gsap.timeline({
            scrollTrigger: { trigger: art, start: 'top 94%', once: true },
            defaults: { ease: 'power3.out', duration: 0.6 },
          });
          timeline.from(art.querySelectorAll('[data-item]'), {
            y: 18,
            opacity: 0,
            stagger: 0.11,
            clearProps: 'transform,opacity',
          });
          const signature = art.querySelector('.r8-lease path[pathLength]');
          if (signature)
            timeline.fromTo(
              signature,
              { strokeDasharray: 1, strokeDashoffset: 1 },
              { strokeDashoffset: 0, duration: 0.65, ease: 'power1.inOut' },
              0.24,
            );
        });
      });
      return () => media.revert();
    },
    { scope: grid },
  );
  return null;
}
