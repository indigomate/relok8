"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion, useReducedMotion, useScroll, useSpring } from "motion/react";
import { useEffect } from "react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const groupedRevealSelector = [
  ".editorial-heading",
  ".category-mosaic",
  ".benefit-list",
  ".why-intro",
  ".market-story__copy",
  ".access-copy",
].join(",");

export function MotionExperience() {
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, {
    stiffness: reduceMotion ? 1000 : 130,
    damping: reduceMotion ? 1000 : 28,
    mass: reduceMotion ? 0.01 : 0.25,
  });

  useGSAP(
    () => {
      if (reduceMotion) return;

      const hero = document.querySelector<HTMLElement>(".promotion-hero");

      if (hero) {
        const titleLines = hero.querySelectorAll(
          ".promotion-copy h1 > span, .promotion-copy h1 > em",
        );
        const introTimeline = gsap.timeline({
          defaults: { ease: "power3.out" },
          onComplete: () => {
            gsap.set(titleLines, {
              clearProps: "transform,opacity,visibility,filter,willChange",
            });
          },
        });

        introTimeline
          .from(".launch-label", {
            autoAlpha: 0,
            y: -14,
            duration: 0.7,
          })
          .from(
            ".promotion-copy h1 > span",
            {
              autoAlpha: 0,
              xPercent: -18,
              y: 8,
              filter: "blur(10px)",
              willChange: "transform,opacity,filter",
              duration: 1.05,
            },
            0.08,
          )
          .from(
            ".promotion-copy h1 > em",
            {
              autoAlpha: 0,
              xPercent: 18,
              y: 8,
              filter: "blur(10px)",
              willChange: "transform,opacity,filter",
              duration: 1.05,
            },
            0.17,
          )
          .from(
            ".promotion-copy > p",
            { autoAlpha: 0, y: 24, duration: 0.8 },
            0.4,
          )
          .from(
            ".promotion-actions > *",
            { autoAlpha: 0, y: 18, stagger: 0.09, duration: 0.68 },
            0.52,
          )
          .from(
            ".hero-proof > span",
            {
              autoAlpha: 0,
              y: 18,
              stagger: 0.08,
              duration: 0.64,
            },
            0.62,
          )
          .from(
            ".promotion-preview",
            {
              autoAlpha: 0,
              x: 54,
              y: 34,
              scale: 0.92,
              rotate: 1.5,
              duration: 1.15,
            },
            0.2,
          );

        gsap
          .timeline({
            scrollTrigger: {
              trigger: hero,
              start: "top top",
              end: "bottom top",
              scrub: 0.9,
            },
          })
          .to(
            ".promotion-copy",
            { yPercent: -7, autoAlpha: 0.78, ease: "none" },
            0,
          )
          .to(
            ".iphone-stage .map-hero",
            { xPercent: 3, yPercent: -4, ease: "none" },
            0,
          );
      }

      const revealElements = gsap.utils.toArray<HTMLElement>("[data-reveal]");
      revealElements.forEach((element, index) => {
        const grouped = element.matches(groupedRevealSelector);
        const targets = grouped
          ? Array.from(element.children).filter(
              (child): child is HTMLElement => child instanceof HTMLElement,
            )
          : [element];
        const direction = index % 2 === 0 ? -1 : 1;
        const delay = Number(element.dataset.revealDelay ?? 0) * 0.08;

        gsap.fromTo(
          targets,
          {
            autoAlpha: 0,
            x: grouped ? direction * 18 : 0,
            y: grouped ? 34 : 40,
            scale: grouped ? 0.975 : 0.988,
            filter: "blur(6px)",
          },
          {
            autoAlpha: 1,
            x: 0,
            y: 0,
            scale: 1,
            filter: "blur(0px)",
            duration: 0.9,
            delay,
            stagger: grouped ? 0.09 : 0,
            ease: "power3.out",
            clearProps: "transform,filter,opacity,visibility",
            scrollTrigger: {
              trigger: element,
              start: "top 86%",
              once: true,
            },
          },
        );
      });

      const refresh = () => ScrollTrigger.refresh();
      window.addEventListener("load", refresh, { once: true });
      void document.fonts?.ready.then(refresh);

      return () => {
        window.removeEventListener("load", refresh);
      };
    },
    { dependencies: [reduceMotion], revertOnUpdate: true },
  );

  useEffect(() => {
    if (reduceMotion) return;

    let frame = 0;
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const target = (event.target as Element | null)?.closest<HTMLElement>(
        ".u-button, .category-feature, .store-badge",
      );
      if (!target) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rect = target.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        target.style.setProperty("--gloss-x", `${x}px`);
        target.style.setProperty("--gloss-y", `${y}px`);
        if (target.classList.contains("category-feature")) {
          const rotateY = ((x / rect.width - 0.5) * 5).toFixed(2);
          const rotateX = ((0.5 - y / rect.height) * 5).toFixed(2);
          target.style.setProperty("--tilt-x", `${rotateX}deg`);
          target.style.setProperty("--tilt-y", `${rotateY}deg`);
        }
      });
    };
    const onPointerOut = (event: PointerEvent) => {
      const target = (event.target as Element | null)?.closest<HTMLElement>(
        ".category-feature",
      );
      if (!target || target.contains(event.relatedTarget as Node | null)) return;
      target.style.setProperty("--tilt-x", "0deg");
      target.style.setProperty("--tilt-y", "0deg");
    };

    document.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerout", onPointerOut, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerout", onPointerOut);
    };
  }, [reduceMotion]);

  return (
    <motion.div
      className="scroll-progress"
      style={{ scaleX: progress }}
      aria-hidden
    />
  );
}
