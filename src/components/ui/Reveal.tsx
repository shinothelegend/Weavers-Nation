'use client';
import { motion, useReducedMotion } from 'framer-motion';

/** Content rises into place once, the first time it is scrolled to. */
export function Reveal({ children, i = 0, className, now }: { children: React.ReactNode; i?: number; className?: string; now?: boolean }) {
  const still = useReducedMotion();
  if (now) return <div className={className}>{children}</div>; // first screen: paint at once
  return (
    <motion.div className={className} initial={still ? false : { opacity: 0, y: 26 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '0px 0px -60px' }}
      transition={{ duration: 0.6, delay: Math.min(i, 5) * 0.06, ease: [0.16, 1, 0.3, 1] }}>
      {children}
    </motion.div>
  );
}
