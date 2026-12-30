'use client';
import Link from 'next/link';
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import type { WeaverCardView } from '@/server/catalog';
import { town } from '@/lib/towns';
import { Photo } from '@/components/ui/Photo';

/** Featured weavers, listed by town. Each town name is written the way people there write it. */
export function Towns({ weavers }: { weavers: WeaverCardView[] }) {
  const [at, setAt] = useState(0);
  const now = weavers[at];
  return (
    <div className="grid gap-10 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
      <ul className="border-t border-white/20">
        {weavers.map((w, i) => {
          const p = town(w.location);
          return (
            <li key={w.id} className="border-b border-white/20">
              <Link href={`/weavers/${w.slug}`} onMouseEnter={() => setAt(i)} onFocus={() => setAt(i)} className="group flex min-h-[92px] items-center gap-4 py-3">
                <Photo src={w.image} alt="" sizes="72px" className="h-[72px] w-[60px] shrink-0 rounded-[10px] lg:hidden" />
                <span className="min-w-0 flex-1">
                  <span lang={p.lang} dir="auto" className={`block text-[1.75rem] font-bold leading-[1.55] transition-colors duration-300 sm:text-[2.5rem] ${i === at ? 'text-white lg:text-saffron-light' : 'text-white'}`}>{p.native || p.name}</span>
                  <span className="block text-[1.02rem] text-[#d5d7ef]">{w.name}, {p.name}</span>
                </span>
                <span className="hidden shrink-0 text-[1.02rem] text-[#d5d7ef] sm:block">{w.primaryCraft}</span>
                <ArrowRight className="shrink-0 text-saffron-light transition-transform duration-300 group-hover:translate-x-1.5" size={22} />
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="relative hidden aspect-[4/5] max-h-[640px] w-full self-start lg:sticky lg:top-28 lg:block">
        <AnimatePresence initial={false}>
          <motion.div key={now.id} className="absolute inset-0" initial={{ clipPath: 'inset(0 0 100% 0)' }} animate={{ clipPath: 'inset(0 0 0% 0)' }} exit={{ opacity: 0.99 }} transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}>
            <Photo src={now.image} alt={`${now.name}, ${now.location}`} sizes="520px" className="jharokha h-full w-full" />
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
