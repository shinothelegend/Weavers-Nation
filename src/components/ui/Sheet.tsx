'use client';
import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const FROM = { right: { x: '108%' }, bottom: { y: '108%' }, top: { y: '-108%' } } as const;
const PLACE = {
  right: 'my-2 ml-auto mr-2 h-[calc(100%-16px)] w-[calc(100%-16px)] max-w-[460px] rounded-[30px] sm:my-3 sm:mr-3 sm:h-[calc(100%-24px)]',
  bottom: 'mx-2 mb-2 mt-auto max-h-[86svh] w-full rounded-[30px]',
  top: 'mx-2 mt-2 max-h-[90svh] w-full self-start rounded-[30px] sm:mx-3 sm:mt-3',
} as const;

/** A panel over the page. Built on <dialog>, so focus stays inside, Esc closes it and focus returns afterwards. */
export function Sheet({ open, onClose, side = 'right', label, children }: { open: boolean; onClose: () => void; side?: keyof typeof FROM; label: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [mounted, setMounted] = useState(false);
  const still = useReducedMotion();
  useEffect(() => {
    if (!open) return;
    // Swap the scrollbar for equal padding, so the shade reaches the window edge and nothing behind it moves.
    const root = document.documentElement, bar = innerWidth - root.clientWidth;
    root.style.overflow = 'hidden'; document.body.style.paddingRight = bar ? `${bar}px` : '';
    setMounted(true); ref.current?.showModal();
    return () => { root.style.overflow = ''; document.body.style.paddingRight = ''; };
  }, [open]);
  const gone = () => { if (!open) { ref.current?.close(); setMounted(false); } };
  return (
    <dialog ref={ref} aria-label={label} onCancel={(e) => { e.preventDefault(); onClose(); }}
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none bg-transparent p-0 text-body backdrop:bg-transparent">
      {mounted && (
        <motion.div className="flex h-full w-full overflow-hidden" initial={{ backgroundColor: 'rgba(14,15,69,0)' }} animate={{ backgroundColor: open ? 'rgba(14,15,69,.55)' : 'rgba(14,15,69,0)' }}
          onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
          <motion.div initial={still ? false : FROM[side]} animate={open ? { x: 0, y: 0 } : FROM[side]} transition={{ duration: still ? 0 : 0.38, ease: [0.22, 1, 0.3, 1] }} onAnimationComplete={gone}
            className={`flex flex-col overflow-y-auto overscroll-contain bg-card ${PLACE[side]}`}>
            {children}
          </motion.div>
        </motion.div>
      )}
    </dialog>
  );
}
