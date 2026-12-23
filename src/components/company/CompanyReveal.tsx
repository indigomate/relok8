import { motion, useReducedMotion } from 'motion/react';
import type { ComponentProps } from 'react';

/** Reveal an existing content group once; do not hide content from SSR or reduced-motion users. */
export function CompanyReveal({ children, ...props }: ComponentProps<typeof motion.div>) {
  const reduce = useReducedMotion();
  return <motion.div {...props} initial={false} whileInView={reduce ? undefined : { y: [12, 0], opacity: [.88, 1] }} viewport={{ once: true, amount: .2 }} transition={{ duration: .55, ease: [.22, 1, .36, 1] }}>{children}</motion.div>;
}
