import { useEffect } from 'react';

const REVEAL_SELECTOR = [
  'main.r8-motion-page > :is(header, section, nav, footer)',
  'main.r8-motion-page > div > :is(header, section, nav, footer)',
  '.r8-motion-app [data-motion-reveal]',
].join(',');

/** Adds one-time, viewport-triggered reveals to route content without hiding it when motion is reduced. */
export function useScrollReveal() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('.r8-motion-app');
    if (!root || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const element = entry.target as HTMLElement;
        element.dataset.r8Reveal = 'visible';
        observer.unobserve(element);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -28px 0px' });

    const scan = () => {
      root.querySelectorAll<HTMLElement>(REVEAL_SELECTOR).forEach((element, index) => {
        if (element.dataset.r8Reveal) return;
        element.style.setProperty('--r8-reveal-delay', `${Math.min(index % 5, 4) * 55}ms`);
        element.dataset.r8Reveal = 'pending';
        observer.observe(element);
      });
    };

    let frame = 0;
    const scheduleScan = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => { frame = 0; scan(); });
    };

    scan();
    const mutations = new MutationObserver(scheduleScan);
    mutations.observe(root, { childList: true, subtree: true });
    return () => {
      mutations.disconnect();
      observer.disconnect();
      root.querySelectorAll<HTMLElement>('[data-r8-reveal="pending"]').forEach((element) => {
        delete element.dataset.r8Reveal;
        element.style.removeProperty('--r8-reveal-delay');
      });
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);
}

