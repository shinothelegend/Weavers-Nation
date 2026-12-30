'use client';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';

const BANDS = ['#F58220', '#FFFFFF', '#0E7A35', '#17196B', '#F58220', '#FFFFFF', '#0E7A35'];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Page changes. Internal links are covered by weft bands from alternate sides.
 * Links marked data-morph (product cards) carry their photo into the product page instead.
 */
export function Transitions() {
  const router = useRouter();
  const path = usePathname();
  const box = useRef<HTMLDivElement>(null);
  const arrived = useRef<(() => void) | null>(null);
  const busy = useRef(false);

  useEffect(() => { arrived.current?.(); arrived.current = null; }, [path]);

  useEffect(() => {
    const land = () => Promise.race([new Promise<void>((r) => { arrived.current = r; }), wait(6000)]);
    const onClick = async (e: MouseEvent) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest?.('a');
      if (!a || a.target || a.hasAttribute('download') || a.origin !== location.origin) return;
      if (a.pathname === location.pathname || /^\/(admin|api|uploads)/.test(a.pathname)) return;
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      e.preventDefault();
      if (busy.current) return;
      busy.current = true;
      const href = a.pathname + a.search + a.hash;
      try {
        const start = (document as any).startViewTransition?.bind(document);
        const pic = a.hasAttribute('data-morph') ? a.querySelector<HTMLElement>('[data-piece]') : null;
        if (start && pic) {
          pic.style.setProperty('view-transition-name', 'piece');
          const v = start(async () => { const l = land(); router.push(href); await l; pic.style.removeProperty('view-transition-name'); });
          v.ready.catch(() => {});
          await v.finished.catch(() => {});
        } else {
          const el = box.current!;
          el.className = 'weft on';
          void el.offsetWidth;
          el.className = 'weft on in';
          const l = land();
          await wait(440);
          router.push(href);
          await l;
          await wait(40);
          el.className = 'weft on in out';
          await wait(500);
          el.className = 'weft';
        }
      } finally { busy.current = false; }
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [router]);

  return (
    <div ref={box} className="weft" aria-hidden="true">
      {BANDS.map((c, n) => <i key={n} className="weave" style={{ backgroundColor: c, ['--n' as string]: n }} />)}
    </div>
  );
}
