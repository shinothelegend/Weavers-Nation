'use client';
import { useId, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';

/** A section that opens and closes smoothly. */
export function Fold({ title, open: first = false, children }: { title: string; open?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(first);
  const id = useId(), still = useReducedMotion();
  const glide = still ? { duration: 0 } : { duration: 0.22, ease: 'easeOut' as const };
  return (
    <div className="py-2">
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className="flex min-h-[52px] w-full items-center justify-between font-bold text-navy">{title}<motion.span animate={{ rotate: open ? 180 : 0 }} transition={glide}><ChevronDown size={21} strokeWidth={2.4} /></motion.span></button>
      <AnimatePresence initial={false}>
        {open && <motion.div id={id} className="-mx-1 overflow-hidden px-1" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={glide}>{children}</motion.div>}
      </AnimatePresence>
    </div>
  );
}
